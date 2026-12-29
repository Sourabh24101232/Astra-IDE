from typing import Any

import httpx

from app.config import settings


class InsufficientCreditsError(RuntimeError):
    pass


class AuthServiceError(RuntimeError):
    def __init__(self, message: str, status_code: int = 502):
        super().__init__(message)
        self.status_code = status_code


def _headers() -> dict[str, str]:
    return {"x-internal-secret": settings.INTERNAL_SERVICE_SECRET}


def _extract_detail(response: httpx.Response) -> str:
    try:
        payload = response.json()
        if isinstance(payload, dict) and payload.get("message"):
            return str(payload["message"])
    except ValueError:
        pass
    return response.text or f"Auth service error ({response.status_code})"


async def _post(path: str, json_body: dict[str, Any]) -> dict[str, Any]:
    url = f"{settings.AUTH_SERVICE}{path}"
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.post(url, headers=_headers(), json=json_body)
    except httpx.HTTPError as exc:
        raise AuthServiceError(f"Auth service request failed: {exc}", status_code=502)

    if response.status_code == 402:
        raise InsufficientCreditsError(_extract_detail(response))

    if not response.is_success:
        raise AuthServiceError(
            _extract_detail(response),
            status_code=response.status_code,
        )

    data = response.json()
    return data if isinstance(data, dict) else {}


async def deduct_credits(user_id: str, amount: int = 10) -> int:
    data = await _post(
        "/user/deduct-credits",
        {"userId": str(user_id), "amount": int(amount)},
    )
    return int(data.get("credits", 0))


async def add_credits(user_id: str, credits: int = 10) -> int:
    data = await _post(
        "/user/add-credits",
        {"userId": str(user_id), "credits": int(credits)},
    )
    return int(data.get("credits", 0))
