import json
from typing import Any

from langchain_core.messages import AnyMessage, SystemMessage, ToolMessage

from app.graph.prompts import CODER_PROMPT
from app.graph.state import AgentState, get_recent_messages
from app.graph.tools import build_file_tools
from app.llm import get_llm

TRACKED_OPERATIONS = {
    "folder_created",
    "file_created",
    "file_updated",
    "file_deleted",
}


def _collect_changed_files(
    messages: list[AnyMessage] | None,
    existing: list[dict[str, Any]] | None = None,
) -> list[dict[str, Any]]:
    tracked: dict[tuple[str, str], dict[str, Any]] = {}
    for item in existing or []:
        key = (str(item.get("operation", "")), str(item.get("id", "")))
        if key[0] and key[1]:
            tracked[key] = dict(item)

    for msg in messages or []:
        if not isinstance(msg, ToolMessage):
            continue
        raw = msg.content if isinstance(msg.content, str) else ""
        if not raw:
            continue
        try:
            payload = json.loads(raw)
        except (TypeError, ValueError):
            continue
        if not isinstance(payload, dict) or not payload.get("success"):
            continue
        operation = payload.get("operation")
        if operation not in TRACKED_OPERATIONS:
            continue

        node = payload.get("file") or payload.get("folder") or {}
        if not isinstance(node, dict):
            continue
        node_id = str(node.get("_id") or "")
        if not node_id:
            continue

        entry: dict[str, Any] = {
            "operation": operation,
            "id": node_id,
            "name": node.get("name"),
            "type": node.get("type"),
            "parentId": node.get("parentId"),
            "language": node.get("language"),
        }
        if "beforeContent" in payload:
            entry["beforeContent"] = payload["beforeContent"]
        if "afterContent" in payload:
            entry["afterContent"] = payload["afterContent"]

        tracked[(operation, node_id)] = entry

    return list(tracked.values())


def _build_system_message(state: AgentState) -> SystemMessage:
    sections = [CODER_PROMPT]

    plan = (state.get("plan") or "").strip()
    if plan:
        sections.append(
            "==================================================\n"
            "IMPLEMENTATION PLAN\n"
            "==================================================\n"
            f"Follow this plan carefully:\n\n{plan}"
        )

    review_feedback = (state.get("review_feedback") or "").strip()
    if review_feedback:
        sections.append(
            "==================================================\n"
            "REVIEWER FEEDBACK (FIX REQUIRED)\n"
            "==================================================\n"
            "Fix every issue listed below without rewriting unrelated working files:\n\n"
            f"{review_feedback}"
        )
    elif state.get("route") == "debug" and not plan:
        sections.append(
            "==================================================\n"
            "DEBUG MODE\n"
            "==================================================\n"
            "Inspect the relevant files with get_tree/get_file and fix the reported bug directly."
        )

    return SystemMessage(content="\n\n".join(sections))


def make_coder_node(project_id: str, user_id: str):
    tools = build_file_tools(project_id=project_id, user_id=user_id)
    model = get_llm(temperature=0, max_tokens=4096).bind_tools(tools)

    async def coder_node(state: AgentState) -> dict:
        all_messages = state.get("messages") or []
        changed_files = _collect_changed_files(
            messages=all_messages,
            existing=state.get("changed_files"),
        )
        messages = [
            _build_system_message(state),
            *get_recent_messages(all_messages),
        ]
        response = await model.ainvoke(messages)
        return {
            "messages": [response],
            "changed_files": changed_files,
            "active_agent": "coder",
        }

    return coder_node
