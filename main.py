from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import uvicorn
import logging
import time
import uuid
import os

from app.core.config import settings
from app.core.database import connect_to_mongo, close_mongo_connection
from app.api.routes import auth, chat, users
from app.core.exceptions import add_exception_handlers

# ✅ ساخت پوشه logs اگر وجود نداشت
os.makedirs("logs", exist_ok=True)

# ✅ پیکربندی Logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(levelname)s - %(name)s - %(message)s",
    handlers=[
        logging.FileHandler("logs/app.log"),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger("chatbot_api")

@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_to_mongo()
    logger.info("✅ Connected to MongoDB")
    yield
    await close_mongo_connection()
    logger.info("🔻 MongoDB connection closed")

app = FastAPI(
    title="Chatbot API",
    description="A FastAPI chatbot backend with AvalAI integration",
    version="1.0.0",
    lifespan=lifespan
)

# ✅ Middleware لاگ درخواست‌ها و پاسخ‌ها
@app.middleware("http")
async def log_requests(request: Request, call_next):
    request_id = str(uuid.uuid4())
    start_time = time.time()

    client_ip = request.client.host if request.client else "unknown"
    logger.info(f"➡️ [{request_id}] {request.method} {request.url} - Client: {client_ip}")

    response = await call_next(request)
    process_time = time.time() - start_time

    logger.info(f"✅ [{request_id}] {request.method} {request.url} - Status: {response.status_code} - Time: {process_time:.3f}s")
    response.headers["X-Request-ID"] = request_id
    return response

# ✅ CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

add_exception_handlers(app)

# ✅ Routers
app.include_router(auth.router, prefix="/api/v1/auth", tags=["authentication"])
app.include_router(users.router, prefix="/api/v1/users", tags=["users"])
app.include_router(chat.router, prefix="/api/v1/chat", tags=["chat"])

@app.get("/")
async def root():
    return {"message": "Chatbot API is running"}

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8000,
        # reload=True,
        
    )

