import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Synapse Innovations Meeting Minutes API"
    API_VERSION: str = "1.0.0"
    LLM_API_KEY: str = os.getenv("LLM_API_KEY", "your_llm_api_key_here")
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./sql_app.db")

    class Config:
        env_file = ".env"

settings = Settings()
