# app/services/user_service.py
from typing import Optional
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.core.security import get_password_hash, verify_password
from app.models.user import User, UserCreate, UserInDB, UserUpdate
from datetime import datetime

class UserService:
    def __init__(self):
        self.db = get_database()
        self.collection = self.db.users

    async def create_user(self, user_create: UserCreate) -> User:
        # Check if user already exists
        existing_user = await self.collection.find_one({
            "$or": [
                {"email": user_create.email},
                {"username": user_create.username}
            ]
        })
        
        if existing_user:
            raise ValueError("User with this email or username already exists")
        
        user_data = user_create.dict()
        user_data["hashed_password"] = get_password_hash(user_create.password)
        del user_data["password"]
        
        user_in_db = UserInDB(**user_data)
        result = await self.collection.insert_one(user_in_db.dict(by_alias=True))
        
        created_user = await self.collection.find_one({"_id": result.inserted_id})
        return User(**created_user)

    async def get_user_by_username(self, username: str) -> Optional[UserInDB]:
        user_doc = await self.collection.find_one({"username": username})
        if user_doc:
            return UserInDB(**user_doc)
        return None

    async def get_user_by_email(self, email: str) -> Optional[UserInDB]:
        user_doc = await self.collection.find_one({"email": email})
        if user_doc:
            return UserInDB(**user_doc)
        return None

    async def get_user_by_id(self, user_id: str) -> Optional[User]:
        if not ObjectId.is_valid(user_id):
            return None
        
        user_doc = await self.collection.find_one({"_id": ObjectId(user_id)})
        if user_doc:
            return User(**user_doc)
        return None

    async def authenticate_user(self, username: str, password: str) -> Optional[UserInDB]:
        user = await self.get_user_by_username(username)
        if not user:
            return None
        if not verify_password(password, user.hashed_password):
            return None
        return user


    async def update_user(self, user_id: str, user_update: UserUpdate) -> Optional[User]:
        if not ObjectId.is_valid(user_id):
            return None

        update_data = {k: v for k, v in user_update.dict().items() if v is not None}
        if not update_data:
            return await self.get_user_by_id(user_id)

        # ✅ جلوگیری از یوزرنیم/ایمیل تکراری
        if "email" in update_data or "username" in update_data:
            query = {"_id": {"$ne": ObjectId(user_id)}}
            if "email" in update_data:
                query["email"] = update_data["email"]
            if "username" in update_data:
                query["username"] = update_data["username"]
            existing = await self.collection.find_one(query)
            if existing:
                raise ValueError("Email or username already exists")

        update_data["updated_at"] = datetime.utcnow()

        await self.collection.update_one(
            {"_id": ObjectId(user_id)},
            {"$set": update_data}
        )

        return await self.get_user_by_id(user_id)
