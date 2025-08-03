# app/api/routes/chat.py
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from fastapi.responses import StreamingResponse
from typing import List, Optional
import json

from app.core.dependencies import get_current_active_user
from app.services.chat_service import ChatService
from app.services.avalai_service import AvalAIService
from app.models.user import User
from app.models.chat import ChatSession, ChatSessionCreate, ChatSessionUpdate, ChatRequest, ChatResponse
from app.schemas.response import ResponseModel

router = APIRouter()

@router.post("/sessions", response_model=ChatSession)
async def create_chat_session(
    session_data: ChatSessionCreate,
    current_user: User = Depends(get_current_active_user)
):
    """Create a new chat session"""
    chat_service = ChatService()
    
    try:
        session = await chat_service.create_session(str(current_user.id), session_data)
        return session
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to create chat session"
        )

@router.get("/sessions", response_model=List[ChatSession])
async def get_user_sessions(
    limit: int = 50,
    current_user: User = Depends(get_current_active_user)
):
    """Get user's chat sessions"""
    chat_service = ChatService()
    
    try:
        sessions = await chat_service.get_user_sessions(str(current_user.id), limit)
        return sessions
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve chat sessions"
        )

@router.get("/sessions/{session_id}", response_model=ChatSession)
async def get_chat_session(
    session_id: str,
    current_user: User = Depends(get_current_active_user)
):
    """Get a specific chat session"""
    chat_service = ChatService()
    
    session = await chat_service.get_session(session_id, str(current_user.id))
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat session not found"
        )
    
    return session

@router.put("/sessions/{session_id}", response_model=ChatSession)
async def update_chat_session(
    session_id: str,
    session_update: ChatSessionUpdate,
    current_user: User = Depends(get_current_active_user)
):
    """Update a chat session"""
    chat_service = ChatService()
    
    session = await chat_service.update_session(session_id, str(current_user.id), session_update)
    if not session:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat session not found"
        )
    
    return session

@router.delete("/sessions/{session_id}", response_model=ResponseModel)
async def delete_chat_session(
    session_id: str,
    current_user: User = Depends(get_current_active_user)
):
    """Delete a chat session"""
    chat_service = ChatService()
    
    success = await chat_service.delete_session(session_id, str(current_user.id))
    if not success:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Chat session not found"
        )
    
    return ResponseModel(message="Chat session deleted successfully")

@router.post("/completions", response_model=ChatResponse)
async def chat_completion(
    chat_request: ChatRequest,
    current_user: User = Depends(get_current_active_user)
):
    """Send a message and get AI response"""
    chat_service = ChatService()
    
    try:
        response = await chat_service.chat_completion(
            session_id=chat_request.session_id,
            user_id=str(current_user.id),
            user_message=chat_request.message,
            model=chat_request.model or "gpt-4o",
            temperature=chat_request.temperature,
            max_tokens=chat_request.max_tokens,
            stream=chat_request.stream
        )
        
        return ChatResponse(**response)
    
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process chat completion"
        )

@router.post("/stream")
async def stream_chat_completion(
    chat_request: ChatRequest,
    current_user: User = Depends(get_current_active_user)
):
    """Stream chat completion response"""
    if not chat_request.stream:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Stream must be enabled for this endpoint"
        )
    
    chat_service = ChatService()
    avalai_service = AvalAIService()
    
    try:
        # Get or create session
        if chat_request.session_id:
            session = await chat_service.get_session(chat_request.session_id, str(current_user.id))
            if not session:
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="Session not found"
                )
        else:
            # Create new session
            session_create = ChatSessionCreate(
                title=chat_request.message[:50] + "..." if len(chat_request.message) > 50 else chat_request.message,
                model=chat_request.model or "gpt-4o"
            )
            session = await chat_service.create_session(str(current_user.id), session_create)
        
        # Add user message
        from app.models.chat import Message, MessageRole
        user_msg = Message(role=MessageRole.USER, content=chat_request.message)
        await chat_service.add_message(str(session.id), str(current_user.id), user_msg)
        
        # Prepare messages for API
        messages = [{"role": msg.role, "content": msg.content} for msg in session.messages]
        
        async def generate_stream():
            full_response = ""
            async for chunk in avalai_service.stream_chat_completion(
                messages=messages,
                model=chat_request.model or "gpt-4o",
                temperature=chat_request.temperature,
                max_tokens=chat_request.max_tokens
            ):
                full_response += chunk
                yield f"data: {json.dumps({'content': chunk, 'session_id': str(session.id)})}\n\n"
            
            # Add AI response to session
            ai_msg = Message(role=MessageRole.ASSISTANT, content=full_response)
            await chat_service.add_message(str(session.id), str(current_user.id), ai_msg)
            
            yield f"data: {json.dumps({'done': True, 'session_id': str(session.id)})}\n\n"
        
        return StreamingResponse(
            generate_stream(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
            }
        )
    
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to stream chat completion"
        )

@router.get("/models", response_model=List[str])
async def get_available_models(current_user: User = Depends(get_current_active_user)):
    """Get list of available AI models"""
    avalai_service = AvalAIService()
    
    try:
        models = await avalai_service.get_available_models()
        return models
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve available models"
        )