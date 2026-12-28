import os
from dotenv import load_dotenv

load_dotenv()


class Settings:
    PORT: int = int(os.getenv("PORT", "8004"))
    MONGODB_URI: str = os.getenv("MONGODB_URI", "")
    FILE_SERVICE_URL: str = os.getenv("FILE_SERVICE_URL", "http://localhost:8003").rstrip("/")
    AUTH_SERVICE: str = os.getenv("AUTH_SERVICE", "http://localhost:8001").rstrip("/")
    INTERNAL_SERVICE_SECRET: str = os.getenv("INTERNAL_SERVICE_SECRET", "")
    OPENROUTER_API_KEY: str = os.getenv("OPENROUTER_API_KEY", "")
    OPENROUTER_MODEL: str = os.getenv("OPENROUTER_MODEL", "deepseek/deepseek-chat")
    MAX_REVIEW_RETRIES: int = int(os.getenv("MAX_REVIEW_RETRIES", "2"))


settings = Settings()
