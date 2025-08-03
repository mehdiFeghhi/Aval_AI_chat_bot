# app/core/database.py
from motor.motor_asyncio import AsyncIOMotorClient
from motor.motor_asyncio import AsyncIOMotorDatabase
from .config import settings

class Database:
    client = None
    database  = None

db = Database()

async def connect_to_mongo():
    """Create database connection"""
    db.client = AsyncIOMotorClient(settings.MONGODB_URL)
    db.database = db.client[settings.DATABASE_NAME]
    print("Connected to MongoDB")

async def close_mongo_connection():
    """Close database connection"""
    if db.client:
        db.client.close()
        print("Disconnected from MongoDB")

def get_database() :
    """Get database instance"""
    return db.database


# --------------- تابع جدید برای ایجاد ایندکس‌های یکتا -----------------
async def init_indexes():
    users = get_database().users
    await users.create_index("email", unique=True)
    await users.create_index("username", unique=True)
    print("Indexes created on users collection")