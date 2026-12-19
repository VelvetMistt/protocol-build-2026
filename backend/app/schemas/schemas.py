from pydantic import BaseModel, EmailStr, Field


class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str | None = None
    password: str = Field(min_length=8, max_length=128)


class LoginRequest(BaseModel):
    email: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class AnalysisRequest(BaseModel):
    transcript: str = Field(min_length=1, max_length=10000)
    signal_times: list[float] | None = None
    persist: bool = True


class ContactRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    phone: str = Field(min_length=6, max_length=40)
    consent: bool = False


class NotificationRequest(BaseModel):
    contact_id: int
    consent: bool
    risk_level: str
    patterns: list[str]
    reason: str
