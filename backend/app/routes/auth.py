from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.db import get_db
from app.database.models import User
from app.schemas.schemas import RegisterRequest, LoginRequest
from app.utils.security import hash_password, verify_password, create_token, current_user

router = APIRouter(prefix="/api/auth", tags=["authentication"])


def public_user(user: User):
    return {"id": user.id, "name": user.name, "email": user.email, "phone": user.phone,
            "protection_enabled": user.protection_enabled}


@router.post("/register")
def register(data: RegisterRequest, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == str(data.email).lower()).first():
        raise HTTPException(409, "An account with this email already exists")
    if not any(c.isupper() for c in data.password) or not any(c.isdigit() for c in data.password):
        raise HTTPException(400, "Password must include at least one uppercase letter and one number")
    user = User(name=data.name.strip(), email=str(data.email).lower(), phone=data.phone,
                password_hash=hash_password(data.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"access_token": create_token(user.id), "token_type": "bearer", "user": public_user(user)}


@router.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == str(data.email).lower()).first()
    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(401, "Invalid email or password")
    return {"access_token": create_token(user.id), "token_type": "bearer", "user": public_user(user)}


@router.post("/logout")
def logout():
    return {"message": "Logged out. Remove the local session token to complete logout."}


@router.get("/me")
def me(user: User = Depends(current_user)):
    return public_user(user)


@router.post("/forgot-password")
def forgot_password(data: dict):
    return {"message": "Demo mode: no email service is configured. Use a registered account or the demo account to sign in.",
            "demo_email": "demo@scamshield.local"}
