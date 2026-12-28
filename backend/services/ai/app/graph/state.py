from typing import Annotated, Any, Literal, TypedDict

from langchain_core.messages import AnyMessage, HumanMessage
from langgraph.graph.message import add_messages

RouteType = Literal["qa", "generate", "debug"]
ReviewStatus = Literal["approved", "changes_requested"]


class AgentState(TypedDict, total=False):
    messages: Annotated[list[AnyMessage], add_messages]
    route: RouteType
    plan: str
    changed_files: list[dict[str, Any]]
    review_status: ReviewStatus
    review_feedback: str
    revision_count: int
    active_agent: str


def get_recent_messages(
    messages: list[AnyMessage] | None,
    max_messages: int = 12,
) -> list[AnyMessage]:
    if not messages:
        return []
    if len(messages) <= max_messages:
        return list(messages)

    first_user = next(
        (msg for msg in messages if isinstance(msg, HumanMessage)),
        None,
    )
    recent = list(messages[-max_messages:])
    if first_user is not None and all(msg is not first_user for msg in recent):
        return [first_user, *recent]
    return recent
