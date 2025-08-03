# app/api/routes/users.py
from fastapi import APIRouter, Depends, HTTPException, status
from typing import List

from app.core.dependencies import get_current_active_user
from app.services.user_service import UserService
from app.models.user import User, UserUpdate

router = APIRouter()

@router.get("/me", response_model=User)
async def get_current_user_info(current_user: User = Depends(get_current_active_user)):
    """Get current user information"""
    return current_user

@router.put("/me", response_model=User)
async def update_current_user(
    user_update: UserUpdate,
    current_user: User = Depends(get_current_active_user)
):
    """Update current user information"""
    user_service = UserService()
    
    updated_user = await user_service.update_user(str(current_user.id), user_update)
    if not updated_user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    return updated_user