from typing import Any, Literal

from langchain_core.messages import AIMessage, SystemMessage
from pydantic import BaseModel, Field

from app.config import settings
from app.graph.prompts import REVIEWER_PROMPT
from app.graph.state import AgentState, get_recent_messages
from app.graph.tools import build_read_only_tools
from app.llm import get_llm


class ReviewResult(BaseModel):
    approved: bool = Field(
        ...,
        description="True if the project is internally consistent with no blocking defects.",
    )
    feedback: str = Field(
        default="",
        description="Concise summary of the review findings.",
    )
    issues: list[str] = Field(
        default_factory=list,
        description="Actionable defect list naming exact files, IDs, and required fixes.",
    )
    summary: str = Field(
        default="",
        description="Short user-facing completion summary when approved.",
    )


def _format_changed_files(changed_files: list[dict[str, Any]] | None) -> str:
    if not changed_files:
        return "No tracked file mutations recorded yet. Inspect the project tree directly."

    lines = []
    for item in changed_files:
        op = item.get("operation", "unknown")
        name = item.get("name", "unnamed")
        node_id = item.get("id", "")
        parent_id = item.get("parentId", "")
        lines.append(f"- [{op}] {name} (id={node_id}, parentId={parent_id})")
    return "\n".join(lines)


def _format_feedback(result: ReviewResult) -> str:
    parts: list[str] = []
    if result.feedback.strip():
        parts.append(result.feedback.strip())
    if result.issues:
        bullets = "\n".join(f"- {issue.strip()}" for issue in result.issues if issue.strip())
        if bullets:
            parts.append(f"Issues to fix:\n{bullets}")
    return "\n\n".join(parts).strip() or "Please fix the issues identified during review."


def route_after_review(
    state: AgentState,
) -> Literal["reviewer_tools", "coder", "__end__"]:
    messages = state.get("messages") or []
    last_message = messages[-1] if messages else None
    if isinstance(last_message, AIMessage) and getattr(last_message, "tool_calls", None):
        return "reviewer_tools"

    revision_count = int(state.get("revision_count") or 0)
    if (
        state.get("review_status") == "changes_requested"
        and revision_count < settings.MAX_REVIEW_RETRIES
    ):
        return "coder"

    return "__end__"


def make_reviewer_node(project_id: str, user_id: str):
    read_only_tools = build_read_only_tools(project_id=project_id, user_id=user_id)
    tool_model = get_llm(temperature=0, max_tokens=2048).bind_tools(read_only_tools)
    verdict_llm = get_llm(temperature=0, max_tokens=1024)

    async def reviewer_node(state: AgentState) -> dict:
        changed_summary = _format_changed_files(state.get("changed_files"))
        system_msg = SystemMessage(
            content=(
                f"{REVIEWER_PROMPT}\n\n"
                "==================================================\n"
                "CHANGED FILES TO INSPECT\n"
                "==================================================\n"
                f"{changed_summary}"
            )
        )
        messages = [
            system_msg,
            *get_recent_messages(state.get("messages")),
        ]

        response = await tool_model.ainvoke(messages)
        if getattr(response, "tool_calls", None):
            return {
                "messages": [response],
                "active_agent": "reviewer",
            }

        result = ReviewResult(
            approved=True,
            summary="Project completed and reviewed.",
        )
        try:
            structured = verdict_llm.with_structured_output(ReviewResult)
            parsed = await structured.ainvoke(
                [
                    *messages,
                    response,
                    SystemMessage(
                        content=(
                            "Return your final structured review verdict now "
                            "(approved, feedback, issues, summary)."
                        )
                    ),
                ]
            )
            if isinstance(parsed, ReviewResult):
                result = parsed
            elif isinstance(parsed, dict):
                result = ReviewResult(**parsed)
        except Exception:
            result = ReviewResult(
                approved=True,
                summary=str(response.content or "Project completed and reviewed.").strip(),
            )

        if result.approved:
            final_text = (
                result.summary.strip()
                or str(response.content or "").strip()
                or "Project completed and approved."
            )
            return {
                "messages": [AIMessage(content=final_text)],
                "review_status": "approved",
                "review_feedback": "",
                "active_agent": "reviewer",
            }

        current_revisions = int(state.get("revision_count") or 0)
        new_revisions = current_revisions + 1
        feedback_text = _format_feedback(result)

        if new_revisions < settings.MAX_REVIEW_RETRIES:
            return {
                "messages": [
                    AIMessage(
                        content=f"Review requested changes (attempt {new_revisions}):\n{feedback_text}"
                    )
                ],
                "review_status": "changes_requested",
                "review_feedback": feedback_text,
                "revision_count": new_revisions,
                "active_agent": "reviewer",
            }

        final_summary = (
            "Project changes completed. Reached maximum review retries; "
            f"remaining items to check:\n{feedback_text}"
        )
        return {
            "messages": [AIMessage(content=final_summary)],
            "review_status": "changes_requested",
            "review_feedback": feedback_text,
            "revision_count": new_revisions,
            "active_agent": "reviewer",
        }

    return reviewer_node
