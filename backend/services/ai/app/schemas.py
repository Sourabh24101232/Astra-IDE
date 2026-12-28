from typing import Literal

from pydantic import BaseModel, Field

from app.graph.agents.reviewer import ReviewResult
from app.graph.agents.supervisor import RouteDecision


class HistoryMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    projectId: str = Field(..., min_length=1)
    message: str = Field(..., min_length=1)
    history: list[HistoryMessage] = Field(default_factory=list)


__all__ = [
    "HistoryMessage",
    "ChatRequest",
    "RouteDecision",
    "ReviewResult",
]
