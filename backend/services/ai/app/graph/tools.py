import json
from typing import Any

from langchain_core.tools import StructuredTool
from pydantic import BaseModel, Field

from app import file_client


class GetTreeInput(BaseModel):
    pass


class GetFileInput(BaseModel):
    fileId: str = Field(..., min_length=1, description="Exact ID of the file to read.")


class CreateFolderInput(BaseModel):
    name: str = Field(..., min_length=1, description="Name of the new folder.")
    parentId: str = Field(
        ...,
        min_length=1,
        description="Exact ID of the parent folder from get_tree.",
    )


class CreateFileInput(BaseModel):
    name: str = Field(..., min_length=1, description="Name of the new file.")
    parentId: str = Field(
        ...,
        min_length=1,
        description="Exact ID of the parent folder from get_tree.",
    )
    content: str = Field(..., description="Complete file content.")
    language: str | None = Field(
        default="plaintext",
        description="Language identifier for the file (defaults to 'plaintext').",
    )


class UpdateFileInput(BaseModel):
    fileId: str = Field(..., min_length=1, description="Exact ID of the existing file.")
    content: str = Field(..., description="Complete updated file content.")
    name: str | None = Field(
        default=None,
        description="Optional new file name when renaming.",
    )


class DeleteFileInput(BaseModel):
    fileId: str = Field(
        ...,
        min_length=1,
        description="Exact ID of the existing file to delete.",
    )


def _compact_tree(items: list[dict[str, Any]] | None) -> list[dict[str, Any]]:
    if not items:
        return []
    return [
        {
            "_id": item.get("_id"),
            "parentId": item.get("parentId"),
            "name": item.get("name"),
            "type": item.get("type"),
            "language": item.get("language"),
            "extension": item.get("extension"),
            "children": _compact_tree(item.get("children") or []),
        }
        for item in items
    ]


def _json_error(message: str, instruction: str | None = None) -> str:
    payload: dict[str, Any] = {
        "success": False,
        "error": message,
    }
    if instruction:
        payload["instruction"] = instruction
    return json.dumps(payload)


def build_read_only_tools(project_id: str, user_id: str) -> list[StructuredTool]:
    async def get_tree_fn() -> str:
        try:
            result = await file_client.get_tree(user_id=user_id, project_id=project_id)
            tree = _compact_tree(result if isinstance(result, list) else [])
            return json.dumps({"success": True, "tree": tree})
        except RuntimeError as exc:
            return _json_error(str(exc))

    async def get_file_fn(fileId: str) -> str:
        try:
            file_doc = await file_client.get_file(user_id=user_id, file_id=fileId)
        except RuntimeError as exc:
            return _json_error(str(exc))

        if not file_doc:
            return _json_error("file not found")

        if file_doc.get("type") != "file":
            return _json_error(
                "The provided ID belongs to a folder, not a file.",
                instruction="Do not call get_file for folders. Use the folder ID as parentId.",
            )

        return json.dumps(
            {
                "success": True,
                "file": {
                    "_id": file_doc.get("_id"),
                    "name": file_doc.get("name"),
                    "type": file_doc.get("type"),
                    "content": file_doc.get("content") or "",
                    "language": file_doc.get("language"),
                    "extension": file_doc.get("extension"),
                    "parentId": file_doc.get("parentId"),
                },
            }
        )

    get_tree_tool = StructuredTool.from_function(
        coroutine=get_tree_fn,
        name="get_tree",
        description=(
            "Get the complete project file and folder tree.\n\n"
            "IMPORTANT:\n"
            "1. Use this when the project structure is unknown.\n"
            "2. Do not repeatedly call get_tree.\n"
            "3. type='folder' means folder; type='file' means file.\n"
            "4. Folder IDs are used as parentId.\n"
            "5. NEVER call get_file with a folder ID.\n"
            "6. Use the exact IDs returned by this tool."
        ),
        args_schema=GetTreeInput,
    )

    get_file_tool = StructuredTool.from_function(
        coroutine=get_file_fn,
        name="get_file",
        description=(
            "Read an EXISTING FILE before modifying it.\n\n"
            "STRICT RULES:\n"
            "1. fileId must belong to a file.\n"
            "2. NEVER pass a folder ID.\n"
            "3. Use the exact file ID from get_tree.\n"
            "4. Call this before update_file.\n"
            "5. Do not call this repeatedly for the same file."
        ),
        args_schema=GetFileInput,
    )

    return [get_tree_tool, get_file_tool]


def build_file_tools(project_id: str, user_id: str) -> list[StructuredTool]:
    read_only = build_read_only_tools(project_id=project_id, user_id=user_id)

    async def create_folder_fn(name: str, parentId: str) -> str:
        try:
            folder = await file_client.create_folder(
                user_id=user_id,
                project_id=project_id,
                parent_id=parentId,
                name=name,
            )
            return json.dumps(
                {
                    "success": True,
                    "operation": "folder_created",
                    "folder": {
                        "_id": folder.get("_id"),
                        "name": folder.get("name"),
                        "type": folder.get("type"),
                        "parentId": folder.get("parentId"),
                    },
                }
            )
        except RuntimeError as exc:
            return _json_error(str(exc))

    async def create_file_fn(
        name: str,
        parentId: str,
        content: str,
        language: str | None = "plaintext",
    ) -> str:
        try:
            file_doc = await file_client.create_file(
                user_id=user_id,
                project_id=project_id,
                parent_id=parentId,
                name=name,
                content=content,
                language=language or "plaintext",
            )
            after_content = file_doc.get("content", content)
            return json.dumps(
                {
                    "success": True,
                    "operation": "file_created",
                    "file": {
                        "_id": file_doc.get("_id"),
                        "name": file_doc.get("name"),
                        "type": file_doc.get("type"),
                        "parentId": file_doc.get("parentId"),
                        "language": file_doc.get("language"),
                        "content": after_content,
                    },
                    "beforeContent": "",
                    "afterContent": after_content,
                }
            )
        except RuntimeError as exc:
            return _json_error(str(exc))

    async def update_file_fn(
        fileId: str,
        content: str,
        name: str | None = None,
    ) -> str:
        try:
            existing = await file_client.get_file(user_id=user_id, file_id=fileId)
        except RuntimeError as exc:
            return _json_error(str(exc))

        if not existing:
            return _json_error("file not found")

        if existing.get("type") != "file":
            return _json_error(
                "The provided ID belongs to a folder, not a file.",
                instruction="Do not call update_file for folders. Provide an actual file ID.",
            )

        before_content = existing.get("content") or ""

        try:
            updated = await file_client.update_file(
                user_id=user_id,
                file_id=fileId,
                content=content,
                name=name,
            )
            after_content = updated.get("content", content)
            return json.dumps(
                {
                    "success": True,
                    "operation": "file_updated",
                    "file": {
                        "_id": updated.get("_id"),
                        "name": updated.get("name"),
                        "type": updated.get("type"),
                        "parentId": updated.get("parentId"),
                        "language": updated.get("language"),
                        "content": after_content,
                    },
                    "beforeContent": before_content,
                    "afterContent": after_content,
                }
            )
        except RuntimeError as exc:
            return _json_error(str(exc))

    async def delete_file_fn(fileId: str) -> str:
        try:
            deleted = await file_client.delete_file(user_id=user_id, file_id=fileId)
            return json.dumps(
                {
                    "success": True,
                    "operation": "file_deleted",
                    "file": {
                        "_id": deleted.get("_id"),
                        "name": deleted.get("name"),
                    },
                }
            )
        except RuntimeError as exc:
            return _json_error(str(exc))

    create_folder_tool = StructuredTool.from_function(
        coroutine=create_folder_fn,
        name="create_folder",
        description=(
            "Create a new folder.\n\n"
            "RULES:\n"
            "1. Create parent folders first.\n"
            "2. Use exact parentId from get_tree.\n"
            "3. Never create duplicate folders.\n"
            "4. Do not call get_tree again just to verify the folder."
        ),
        args_schema=CreateFolderInput,
    )

    create_file_tool = StructuredTool.from_function(
        coroutine=create_file_fn,
        name="create_file",
        description=(
            "Create a NEW FILE.\n\n"
            "RULES:\n"
            "1. Use get_tree first when project structure is unknown.\n"
            "2. Use exact folder ID as parentId.\n"
            "3. Never create duplicate files.\n"
            "4. Send complete file content.\n"
            "5. Create folders before files inside them.\n"
            "6. Continue creating all required files."
        ),
        args_schema=CreateFileInput,
    )

    update_file_tool = StructuredTool.from_function(
        coroutine=update_file_fn,
        name="update_file",
        description=(
            "Update an EXISTING FILE.\n\n"
            "RULES:\n"
            "1. Call get_file before updating.\n"
            "2. fileId must be an actual file ID.\n"
            "3. NEVER use a folder ID.\n"
            "4. Send the complete updated file content.\n"
            "5. Do not update files that do not exist."
        ),
        args_schema=UpdateFileInput,
    )

    delete_file_tool = StructuredTool.from_function(
        coroutine=delete_file_fn,
        name="delete_file",
        description=(
            "Delete an EXISTING FILE from the project.\n\n"
            "STRICT RULES:\n"
            "1. fileId must belong to an actual file.\n"
            "2. NEVER pass a folder ID.\n"
            "3. Use the exact file ID from get_tree.\n"
            "4. Do not delete a file unless the user's request requires it."
        ),
        args_schema=DeleteFileInput,
    )

    return [
        *read_only,
        create_folder_tool,
        create_file_tool,
        update_file_tool,
        delete_file_tool,
    ]
