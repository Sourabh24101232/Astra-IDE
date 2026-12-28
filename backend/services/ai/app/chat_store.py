from datetime import datetime, timezone
from typing import Any

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorCollection

from app.config import settings

_client: AsyncIOMotorClient | None = None
COLLECTION_NAME = "ai_chat_messages"


def _get_collection() -> AsyncIOMotorCollection | None:
    global _client
    if not settings.MONGODB_URI:
        return None
    if _client is None:
        _client = AsyncIOMotorClient(settings.MONGODB_URI)
    db = _client.get_default_database(default="astra_ide")
    return db[COLLECTION_NAME]


async def save_message(
    project_id: str,
    user_id: str,
    role: str,
    content: str,
    meta: dict[str, Any] | None = None,
) -> dict[str, Any] | None:
    collection = _get_collection()
    if collection is None:
        return None

    doc: dict[str, Any] = {
        "projectId": str(project_id),
        "userId": str(user_id),
        "role": role,
        "content": content,
        "meta": meta or {},
        "createdAt": datetime.now(timezone.utc),
    }
    result = await collection.insert_one(doc)
    return {
        "_id": str(result.inserted_id),
        "projectId": doc["projectId"],
        "role": doc["role"],
        "content": doc["content"],
        "meta": doc["meta"],
        "createdAt": doc["createdAt"].isoformat(),
    }


async def get_history(
    project_id: str,
    user_id: str,
    limit: int = 100,
) -> list[dict[str, Any]]:
    collection = _get_collection()
    if collection is None:
        return []

    cursor = (
        collection.find(
            {"projectId": str(project_id), "userId": str(user_id)},
            {"userId": 0},
        )
        .sort("createdAt", 1)
        .limit(limit)
    )
    items: list[dict[str, Any]] = []
    async for doc in cursor:
        created_at = doc.get("createdAt")
        items.append(
            {
                "_id": str(doc.get("_id")),
                "projectId": doc.get("projectId"),
                "role": doc.get("role"),
                "content": doc.get("content", ""),
                "meta": doc.get("meta") or {},
                "createdAt": (
                    created_at.isoformat()
                    if isinstance(created_at, datetime)
                    else str(created_at or "")
                ),
            }
        )
    return items


async def clear_history(project_id: str, user_id: str) -> int:
    collection = _get_collection()
    if collection is None:
        return 0

    result = await collection.delete_many(
        {"projectId": str(project_id), "userId": str(user_id)}
    )
    return int(result.deleted_count)


async def close_client() -> None:
    global _client
    if _client is not None:
        _client.close()
        _client = None
