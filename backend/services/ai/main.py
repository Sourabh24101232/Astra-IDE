import json
import logging
from contextlib import asynccontextmanager
from typing import Any

import uvicorn
from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import StreamingResponse
from langchain_core.messages import AIMessage, HumanMessage, ToolMessage

from app import auth_client, chat_store
from app.auth_client import AuthServiceError, InsufficientCreditsError
from app.config import settings
from app.graph.graph import GRAPH_CONFIG, build_graph
from app.schemas import ChatRequest, HistoryMessage

logger = logging.getLogger("astra-ide-ai")
AI_REQUEST_CREDIT_COST = 10


@asynccontextmanager
async def lifespan(_app: FastAPI):
    yield
    await chat_store.close_client()


app = FastAPI(title="Astra IDE AI Service", lifespan=lifespan)


def _sse_event(event_type: str, data: dict[str, Any] | None = None) -> str:
    return f"event:{event_type}\ndata:{json.dumps(data or {})}\n\n"


def _extract_text(content: Any) -> str:
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts: list[str] = []
        for item in content:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict) and item.get("type") == "text":
                parts.append(str(item.get("text", "")))
        return "".join(parts)
    return str(content or "")


def _build_history(history: list[HistoryMessage]) -> list[AIMessage | HumanMessage]:
    messages: list[AIMessage | HumanMessage] = []
    for item in history[-6:]:
        text = (item.content or "").strip()
        if not text:
            continue
        if item.role == "user":
            messages.append(HumanMessage(content=text))
        elif item.role == "assistant":
            messages.append(AIMessage(content=text))
    return messages


def _require_user_id(request: Request) -> str:
    user_id = (request.headers.get("x-user-id") or "").strip()
    if not user_id:
        raise HTTPException(status_code=401, detail="Unauthorized: missing x-user-id")
    return user_id


@app.get("/")
async def root() -> dict[str, str]:
    return {"service": "astra-ide-ai", "status": "ok"}


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "service": "ai"}


@app.get("/history/{project_id}")
async def history(project_id: str, request: Request) -> dict[str, Any]:
    user_id = _require_user_id(request)
    try:
        messages = await chat_store.get_history(project_id=project_id, user_id=user_id)
        return {"success": True, "messages": messages}
    except Exception as exc:
        logger.exception("Failed to load chat history")
        raise HTTPException(status_code=500, detail=f"Failed to load history: {exc}")


@app.delete("/history/{project_id}")
async def delete_history(project_id: str, request: Request) -> dict[str, Any]:
    user_id = _require_user_id(request)
    try:
        deleted_count = await chat_store.clear_history(
            project_id=project_id, user_id=user_id
        )
        return {"success": True, "deletedCount": deleted_count}
    except Exception as exc:
        logger.exception("Failed to clear chat history")
        raise HTTPException(status_code=500, detail=f"Failed to clear history: {exc}")


@app.post("/chat")
async def chat(payload: ChatRequest, request: Request):
    user_id = _require_user_id(request)
    project_id = payload.projectId.strip()
    user_message = payload.message.strip()

    if not project_id:
        raise HTTPException(status_code=400, detail="projectId is required")
    if not user_message:
        raise HTTPException(status_code=400, detail="message is required")

    try:
        remaining_credits = await auth_client.deduct_credits(
            user_id=user_id,
            amount=AI_REQUEST_CREDIT_COST,
        )
    except InsufficientCreditsError:
        raise HTTPException(
            status_code=402,
            detail="Insufficient credits. Please upgrade your plan to continue.",
        )
    except AuthServiceError as exc:
        status = exc.status_code if exc.status_code in (400, 404) else 502
        raise HTTPException(status_code=status, detail=str(exc))

    try:
        await chat_store.save_message(
            project_id=project_id,
            user_id=user_id,
            role="user",
            content=user_message,
        )
    except Exception as exc:
        logger.warning("Could not persist user chat message: %s", exc)

    async def event_generator():
        final_message = ""
        agents_seen: list[str] = []
        file_ops: list[dict[str, Any]] = []
        plan_text = ""
        review_info: dict[str, Any] | None = None

        yield _sse_event(
            "start",
            {
                "success": True,
                "message": "AI Started",
                "credits": remaining_credits,
            },
        )

        try:
            graph = build_graph(project_id=project_id, user_id=user_id)
            messages = _build_history(payload.history)
            messages.append(HumanMessage(content=user_message))

            async for chunk in graph.astream(
                {"messages": messages},
                config=GRAPH_CONFIG,
                stream_mode="updates",
            ):
                if await request.is_disconnected():
                    logger.info("AI client disconnected for project %s", project_id)
                    return

                if not isinstance(chunk, dict):
                    continue

                if "supervisor" in chunk:
                    update = chunk["supervisor"] or {}
                    route = update.get("route", "generate")
                    if "supervisor" not in agents_seen:
                        agents_seen.append("supervisor")
                    yield _sse_event(
                        "agent_start",
                        {"agent": "supervisor", "route": route},
                    )

                if "qa" in chunk:
                    update = chunk["qa"] or {}
                    if "qa" not in agents_seen:
                        agents_seen.append("qa")
                    yield _sse_event("agent_start", {"agent": "qa"})
                    qa_messages = update.get("messages") or []
                    if qa_messages:
                        content = _extract_text(qa_messages[-1].content).strip()
                        if content:
                            final_message = content
                            yield _sse_event("message", {"content": content})

                if "planner" in chunk:
                    update = chunk["planner"] or {}
                    if "planner" not in agents_seen:
                        agents_seen.append("planner")
                    yield _sse_event("agent_start", {"agent": "planner"})
                    plan_text = str(update.get("plan") or "").strip()
                    if plan_text:
                        yield _sse_event("plan", {"plan": plan_text})

                if "coder" in chunk:
                    update = chunk["coder"] or {}
                    if "coder" not in agents_seen:
                        agents_seen.append("coder")
                    yield _sse_event("agent_start", {"agent": "coder"})
                    coder_messages = update.get("messages") or []
                    if coder_messages:
                        last = coder_messages[-1]
                        tool_calls = getattr(last, "tool_calls", None) or []
                        if tool_calls:
                            for call in tool_calls:
                                yield _sse_event(
                                    "tool_start",
                                    {
                                        "tool": call.get("name", ""),
                                        "args": call.get("args") or {},
                                    },
                                )
                        else:
                            content = _extract_text(last.content).strip()
                            if content:
                                final_message = content
                                yield _sse_event("message", {"content": content})

                if "tools" in chunk:
                    update = chunk["tools"] or {}
                    tool_messages = update.get("messages") or []
                    for tool_msg in tool_messages:
                        if not isinstance(tool_msg, ToolMessage):
                            continue
                        raw = tool_msg.content
                        try:
                            result = json.loads(raw) if isinstance(raw, str) else raw
                        except (TypeError, ValueError):
                            continue
                        if isinstance(result, dict) and result.get("operation"):
                            file_ops.append(result)
                            yield _sse_event(str(result["operation"]), result)

                if "reviewer" in chunk:
                    update = chunk["reviewer"] or {}
                    if "reviewer" not in agents_seen:
                        agents_seen.append("reviewer")
                    yield _sse_event("agent_start", {"agent": "reviewer"})
                    rev_messages = update.get("messages") or []
                    last = rev_messages[-1] if rev_messages else None
                    tool_calls = getattr(last, "tool_calls", None) or []
                    if tool_calls:
                        for call in tool_calls:
                            yield _sse_event(
                                "tool_start",
                                {
                                    "tool": call.get("name", ""),
                                    "args": call.get("args") or {},
                                },
                            )
                    else:
                        if update.get("review_status"):
                            review_info = {
                                "status": update.get("review_status"),
                                "feedback": update.get("review_feedback", ""),
                                "revisionCount": int(update.get("revision_count") or 0),
                            }
                            yield _sse_event("review", review_info)
                        if last is not None:
                            content = _extract_text(last.content).strip()
                            if content:
                                final_message = content
                                yield _sse_event("message", {"content": content})

            done_text = final_message or "done"
            try:
                await chat_store.save_message(
                    project_id=project_id,
                    user_id=user_id,
                    role="assistant",
                    content=done_text,
                    meta={
                        "agents": agents_seen,
                        "operations": file_ops,
                        "plan": plan_text,
                        "review": review_info,
                    },
                )
            except Exception as exc:
                logger.warning("Could not persist assistant chat message: %s", exc)

            yield _sse_event("done", {"success": True, "message": done_text})

        except Exception as exc:
            logger.exception("AI stream error")
            refunded = False
            try:
                await auth_client.add_credits(
                    user_id=user_id,
                    credits=AI_REQUEST_CREDIT_COST,
                )
                refunded = True
            except Exception as refund_exc:
                logger.warning(
                    "Failed to refund credits for user %s: %s", user_id, refund_exc
                )
            yield _sse_event(
                "error",
                {
                    "success": False,
                    "message": str(exc) or "AI request failed.",
                    "refunded": refunded,
                },
            )

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream; charset=utf-8",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=settings.PORT, reload=True)
