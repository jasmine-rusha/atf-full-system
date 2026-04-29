"""
Authentication router — register, login, me, demo login, update profile.
"""
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models.models import User
from services.auth_service import (
    verify_password, hash_password,
    create_access_token, get_current_user
)

router = APIRouter()


# ── SCHEMAS ──────────────────────────────────────────────────
class RegisterRequest(BaseModel):
    username:  str
    email:     str
    password:  str
    full_name: Optional[str] = None
    role:      str = "analyst"

class TokenResponse(BaseModel):
    access_token: str
    token_type:   str = "bearer"
    user:         dict

class ProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    email:     Optional[str] = None

class PasswordChange(BaseModel):
    current_password: str
    new_password:     str = Field(..., min_length=6)


# ── ROUTES ───────────────────────────────────────────────────
@router.post("/register", status_code=201, summary="Register new user")
def register(req: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == req.email).first():
        raise HTTPException(400, "Email already registered")
    if db.query(User).filter(User.username == req.username).first():
        raise HTTPException(400, "Username already taken")
    if req.role not in ("admin", "analyst", "viewer"):
        raise HTTPException(400, "Invalid role. Choose: admin, analyst, viewer")

    user = User(
        email=req.email,
        username=req.username,
        hashed_password=hash_password(req.password),
        full_name=req.full_name,
        role=req.role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"message": "Account created successfully", "user_id": user.id, "username": user.username}


@router.post("/login", response_model=TokenResponse, summary="Login and get JWT token")
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == form.username).first()
    if not user or not verify_password(form.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account is deactivated")

    user.last_login = datetime.utcnow()
    db.commit()

    token = create_access_token({"sub": str(user.id)})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": _user_dict(user),
    }


@router.post("/demo-login", response_model=TokenResponse, summary="One-click demo access")
def demo_login(db: Session = Depends(get_db)):
    """Creates a demo admin account if it doesn't exist, then logs in."""
    user = db.query(User).filter(User.username == "demo_analyst").first()
    if not user:
        user = User(
            username="demo_analyst",
            email="demo@atf.local",
            hashed_password=hash_password("demo123"),
            full_name="Demo Analyst",
            role="admin",
        )
        db.add(user); db.commit(); db.refresh(user)

    user.last_login = datetime.utcnow()
    db.commit()
    token = create_access_token({"sub": str(user.id)})
    return {"access_token": token, "token_type": "bearer", "user": _user_dict(user)}


@router.get("/me", summary="Get current user profile")
def me(current_user: User = Depends(get_current_user)):
    return _user_dict(current_user)


@router.patch("/me", summary="Update profile")
def update_profile(
    req: ProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if req.full_name is not None:
        current_user.full_name = req.full_name
    if req.email is not None:
        existing = db.query(User).filter(User.email == req.email, User.id != current_user.id).first()
        if existing:
            raise HTTPException(400, "Email already in use")
        current_user.email = req.email
    db.commit(); db.refresh(current_user)
    return _user_dict(current_user)


@router.post("/change-password", summary="Change password")
def change_password(
    req: PasswordChange,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if not verify_password(req.current_password, current_user.hashed_password):
        raise HTTPException(400, "Current password is incorrect")
    current_user.hashed_password = hash_password(req.new_password)
    db.commit()
    return {"message": "Password changed successfully"}


@router.get("/users", summary="List all users (admin only)")
def list_users(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    if current_user.role != "admin":
        raise HTTPException(403, "Admin access required")
    users = db.query(User).order_by(User.created_at.desc()).all()
    return [_user_dict(u) for u in users]


# ── HELPERS ──────────────────────────────────────────────────
def _user_dict(user: User) -> dict:
    return {
        "id":         user.id,
        "username":   user.username,
        "email":      user.email,
        "full_name":  user.full_name,
        "role":       user.role,
        "is_active":  user.is_active,
        "last_login": user.last_login.isoformat() if user.last_login else None,
        "created_at": user.created_at.isoformat() if user.created_at else None,
    }