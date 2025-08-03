# app/core/config.py
from pydantic_settings import BaseSettings
from typing import Optional
import os

class Settings(BaseSettings):
    # Database
    MONGODB_URL: str = "mongodb://localhost:27017"
    DATABASE_NAME: str = "chatbot_db"
    
    # Authentication
    SECRET_KEY: str = "your-secret-key-change-this-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    # AvalAI
    AVALAI_API_KEY: str = "your-avalai-api-key"
    AVALAI_BASE_URL: str = "https://api.avalai.ir/v1"
    DEFAULT_MODEL: str = "gpt-4o"
    
    # Application
    PROJECT_NAME: str = "Chatbot API"
    VERSION: str = "1.0.0"
    DEBUG: bool = True

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"

settings = Settings()