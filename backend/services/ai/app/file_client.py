from typing import Any

import httpx

from app.config import settings


def _headers(user_id: str) -> dict[str, str]:
    return {"x-user-id": str(user_id)}


async def _request(
    method: str,
    path: str,
    user_id: str,
    json_body: dict[str, Any] | None = None,
) -> Any:
    url = f"{settings.FILE_SERVICE_URL}{path}"
    async with httpx.AsyncClient(timeout=15.0) as client:
        response = await client.request(
            method,
            url,
            headers=_headers(user_id),
            json=json_body,
        )

    if not response.is_success:
        detail = response.text
        try:
            payload = response.json()
            if isinstance(payload, dict) and payload.get("message"):
                detail = str(payload["message"])
        except ValueError:
            pass
        raise RuntimeError(
            f"File service {method} {path} failed ({response.status_code}): {detail}"
        )

    return response.json()


async def get_tree(user_id: str, project_id: str) -> Any:
    return await _request("GET", f"/tree/{project_id}", user_id)


async def get_file(user_id: str, file_id: str) -> Any:
    return await _request("GET", f"/{file_id}", user_id)


async def create_folder(
    user_id: str,
    project_id: str,
    parent_id: str,
    name: str,
) -> Any:
    return await _request(
        "POST",
        "/create-folder",
        user_id,
        json_body={
            "projectId": project_id,
            "parentId": parent_id,
            "name": name,
        },
    )


async def create_file(
    user_id: str,
    project_id: str,
    parent_id: str,
    name: str,
    content: str = "",
    language: str = "plaintext",
) -> Any:
    return await _request(
        "POST",
        "/create-file",
        user_id,
        json_body={
            "projectId": project_id,
            "parentId": parent_id,
            "name": name,
            "content": content,
            "language": language,
        },
    )


async def update_file(
    user_id: str,
    file_id: str,
    content: str = "",
    name: str | None = None,
) -> Any:
    body: dict[str, Any] = {"content": content}
    if name is not None:
        body["name"] = name
    return await _request("POST", f"/update/{file_id}", user_id, json_body=body)


async def delete_file(user_id: str, file_id: str) -> Any:
    return await _request("DELETE", f"/{file_id}", user_id)
