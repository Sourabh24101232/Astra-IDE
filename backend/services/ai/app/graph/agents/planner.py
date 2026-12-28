import json
from typing import Any

from langchain_core.messages import AIMessage, SystemMessage, ToolMessage

from app.graph.prompts import PLANNER_PROMPT
from app.graph.state import AgentState, get_recent_messages
from app.graph.tools import build_read_only_tools
from app.llm import get_llm

MAX_PLANNER_STEPS = 4


def _extract_text(content: Any) -> str:
    if isinstance(content, str):
        return content.strip()
    if isinstance(content, list):
        parts: list[str] = []
        for item in content:
            if isinstance(item, str):
                parts.append(item)
            elif isinstance(item, dict) and item.get("text"):
                parts.append(str(item["text"]))
        return "\n".join(parts).strip()
    return str(content or "").strip()


def make_planner_node(project_id: str, user_id: str):
    async def planner_node(state: AgentState) -> dict:
        read_only_tools = build_read_only_tools(
            project_id=project_id,
            user_id=user_id,
        )
        tool_map = {tool.name: tool for tool in read_only_tools}
        base_llm = get_llm(temperature=0, max_tokens=2048)
        model = base_llm.bind_tools(read_only_tools)

        conversation: list[Any] = [
            SystemMessage(content=PLANNER_PROMPT),
            *get_recent_messages(state.get("messages")),
        ]

        final_response: AIMessage | None = None

        for _ in range(MAX_PLANNER_STEPS):
            response = await model.ainvoke(conversation)
            conversation.append(response)

            tool_calls = getattr(response, "tool_calls", None) or []
            if not tool_calls:
                final_response = response
                break

            for call in tool_calls:
                tool_name = call.get("name", "")
                tool_args = call.get("args") or {}
                call_id = call.get("id") or tool_name
                tool = tool_map.get(tool_name)

                if tool is None:
                    result = json.dumps(
                        {
                            "success": False,
                            "error": f"Tool '{tool_name}' is not allowed in planner mode.",
                        }
                    )
                else:
                    result = await tool.ainvoke(tool_args)

                conversation.append(
                    ToolMessage(
                        content=str(result),
                        tool_call_id=call_id,
                        name=tool_name,
                    )
                )

        if final_response is None:
            conversation.append(
                SystemMessage(
                    content="Stop calling tools and output the final concise implementation plan now."
                )
            )
            final_response = await base_llm.ainvoke(conversation)

        plan_text = _extract_text(final_response.content)
        return {
            "plan": plan_text,
            "active_agent": "planner",
        }

    return planner_node
