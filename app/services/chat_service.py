# app/services/chat_service.py
from typing import List, Optional, Dict, Any
from bson import ObjectId
from datetime import datetime
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.models.chat import ChatSession, ChatSessionCreate, ChatSessionUpdate, Message, MessageRole
from app.services.avalai_service import AvalAIService

class ChatService:
    def __init__(self):
        self.db = get_database()
        self.collection = self.db.chat_sessions
        self.avalai_service = AvalAIService()

    async def create_session(self, user_id: str, session_create: ChatSessionCreate) -> ChatSession:
        session_data = session_create.dict()
        session_data["user_id"] = ObjectId(user_id)
        
        session = ChatSession(**session_data)
        result = await self.collection.insert_one(session.dict(by_alias=True))
        
        created_session = await self.collection.find_one({"_id": result.inserted_id})
        return ChatSession(**created_session)

    async def get_user_sessions(self, user_id: str, limit: int = 50) -> List[ChatSession]:
        cursor = self.collection.find(
            {"user_id": ObjectId(user_id)}
        ).sort("updated_at", -1).limit(limit)
        
        sessions = []
        async for session_doc in cursor:
            sessions.append(ChatSession(**session_doc))
        
        return sessions

    async def get_session(self, session_id: str, user_id: str) -> Optional[ChatSession]:
        if not ObjectId.is_valid(session_id):
            return None
        
        session_doc = await self.collection.find_one({
            "_id": ObjectId(session_id),
            "user_id": ObjectId(user_id)
        })
        
        if session_doc:
            return ChatSession(**session_doc)
        return None

    async def add_message(self, session_id: str, user_id: str, message: Message) -> Optional[ChatSession]:
        if not ObjectId.is_valid(session_id):
            return None
        
        result = await self.collection.update_one(
            {"_id": ObjectId(session_id), "user_id": ObjectId(user_id)},
            {
                "$push": {"messages": message.dict()},
                "$set": {"updated_at": datetime.utcnow()}
            }
        )
        
        if result.modified_count > 0:
            return await self.get_session(session_id, user_id)
        return None

    async def chat_completion(
        self, 
        session_id: str, 
        user_id: str, 
        user_message: str,
        model: str = "gpt-4o",
        temperature: float = 1.0,
        max_tokens: Optional[int] = None,
        stream: bool = False
    ) -> Dict[str, Any]:
        # Get or create session
        if session_id:
            session = await self.get_session(session_id, user_id)
            if not session:
                raise ValueError("Session not found")
        else:
            # Create new session
            session_create = ChatSessionCreate(
                title=user_message[:50] + "..." if len(user_message) > 50 else user_message,
                model=model
            )
            session = await self.create_session(user_id, session_create)
            session_id = str(session.id)

        # Add user message
        user_msg = Message(role=MessageRole.USER, content=user_message)
        session = await self.add_message(session_id, user_id, user_msg)
        
        # Prepare messages for API
        messages = [{"role": msg.role, "content": msg.content} for msg in session.messages]
        # print(f"Messages : {messages}")
        # Get AI response
        ai_response = await self.avalai_service.chat_completion(
            messages=messages,
            model=model,
            temperature=temperature,
            max_tokens=max_tokens,
            stream=stream
        )

        # Add AI response to session
        ai_msg = Message(role=MessageRole.ASSISTANT, content=ai_response["content"])
        await self.add_message(session_id, user_id, ai_msg)

        return {
            "session_id": session_id,
            "message": ai_response["content"],
            "model": model,
            "usage": ai_response.get("usage")
        }

    async def update_session(self, session_id: str, user_id: str, session_update: ChatSessionUpdate) -> Optional[ChatSession]:
        if not ObjectId.is_valid(session_id):
            return None
        
        update_data = {k: v for k, v in session_update.dict().items() if v is not None}
        if not update_data:
            return await self.get_session(session_id, user_id)
        
        update_data["updated_at"] = datetime.utcnow()
        
        result = await self.collection.update_one(
            {"_id": ObjectId(session_id), "user_id": ObjectId(user_id)},
            {"$set": update_data}
        )
        
        if result.modified_count > 0:
            return await self.get_session(session_id, user_id)
        return None

    async def delete_session(self, session_id: str, user_id: str) -> bool:
        if not ObjectId.is_valid(session_id):
            return False
        
        result = await self.collection.delete_one({
            "_id": ObjectId(session_id),
            "user_id": ObjectId(user_id)
        })
        
        return result.deleted_count > 0