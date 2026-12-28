from typing import Literal

from langchain_core.messages import SystemMessage
from pydantic import BaseModel, Field

from app.graph.prompts import QA_PROMPT, SUPERVISOR_PROMPT
from app.graph.state import AgentState, RouteType, get_recent_messages
from app.llm import get_llm


class RouteDecision(BaseModel):
    route: Literal["qa", "generate", "debug"] = Field(
        ...,
        description="Target workflow route: 'qa', 'generate', or 'debug'.",
    )
    reasoning: str = Field(
        default="",
        description="Brief reason for selecting this route.",
    )


async def supervisor_node(state: AgentState) -> dict:
    llm = get_llm(temperature=0, max_tokens=256)
    messages = [
        SystemMessage(content=SUPERVISOR_PROMPT),
        *get_recent_messages(state.get("messages")),
    ]

    route: RouteType = "generate"
    try:
        router = llm.with_structured_output(RouteDecision)
        decision = await router.ainvoke(messages)
        if isinstance(decision, RouteDecision):
            route = decision.route
        elif isinstance(decision, dict) and decision.get("route") in (
            "qa",
            "generate",
            "debug",
        ):
            route = decision["route"]
    except Exception:
        route = "generate"

    return {
        "route": route,
        "active_agent": "supervisor",
        "revision_count": 0,
        "review_feedback": "",
    }


async def qa_node(state: AgentState) -> dict:
    llm = get_llm(temperature=0.2, max_tokens=1536)
    messages = [
        SystemMessage(content=QA_PROMPT),
        *get_recent_messages(state.get("messages")),
    ]
    response = await llm.ainvoke(messages)
    return {
        "messages": [response],
        "active_agent": "qa",
    }
