from typing import Literal

from langchain_core.messages import AIMessage
from langgraph.graph import END, START, StateGraph
from langgraph.prebuilt import ToolNode

from app.graph.agents.coder import make_coder_node
from app.graph.agents.planner import make_planner_node
from app.graph.agents.reviewer import make_reviewer_node, route_after_review
from app.graph.agents.supervisor import qa_node, supervisor_node
from app.graph.state import AgentState
from app.graph.tools import build_file_tools, build_read_only_tools

DEFAULT_RECURSION_LIMIT = 60
GRAPH_CONFIG = {"recursion_limit": DEFAULT_RECURSION_LIMIT}


def _route_from_supervisor(state: AgentState) -> Literal["qa", "planner", "coder"]:
    route = state.get("route")
    if route == "qa":
        return "qa"
    if route == "debug":
        return "coder"
    return "planner"


def _route_after_coder(state: AgentState) -> Literal["tools", "reviewer"]:
    messages = state.get("messages") or []
    last_message = messages[-1] if messages else None
    if isinstance(last_message, AIMessage) and getattr(last_message, "tool_calls", None):
        return "tools"
    return "reviewer"


def build_graph(project_id: str, user_id: str):
    coder_tools = build_file_tools(project_id=project_id, user_id=user_id)
    reviewer_tools = build_read_only_tools(project_id=project_id, user_id=user_id)

    workflow = StateGraph(AgentState)

    workflow.add_node("supervisor", supervisor_node)
    workflow.add_node("qa", qa_node)
    workflow.add_node("planner", make_planner_node(project_id, user_id))
    workflow.add_node("coder", make_coder_node(project_id, user_id))
    workflow.add_node("tools", ToolNode(coder_tools))
    workflow.add_node("reviewer", make_reviewer_node(project_id, user_id))
    workflow.add_node("reviewer_tools", ToolNode(reviewer_tools))

    workflow.add_edge(START, "supervisor")
    workflow.add_conditional_edges(
        "supervisor",
        _route_from_supervisor,
        {
            "qa": "qa",
            "planner": "planner",
            "coder": "coder",
        },
    )
    workflow.add_edge("qa", END)
    workflow.add_edge("planner", "coder")

    workflow.add_conditional_edges(
        "coder",
        _route_after_coder,
        {
            "tools": "tools",
            "reviewer": "reviewer",
        },
    )
    workflow.add_edge("tools", "coder")

    workflow.add_conditional_edges(
        "reviewer",
        route_after_review,
        {
            "reviewer_tools": "reviewer_tools",
            "coder": "coder",
            "__end__": END,
        },
    )
    workflow.add_edge("reviewer_tools", "reviewer")

    return workflow.compile()
