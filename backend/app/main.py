import json
import os
os.environ.setdefault("DISABLE_SQLALCHEMY_CEXT", "1")
from datetime import datetime, timedelta
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from app.database.db import engine, get_db
from app.database import models
from app.database.models import User, TrustedContact, DetectionRecord, Alert
from app.routes.auth import router as auth_router
from app.routes.detection import router as detection_router
from app.routes.contacts import router as contacts_router
from app.utils.security import hash_password, current_user

models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="ScamShield API", version="1.0.0")
frontend_url = os.getenv("FRONTEND_URL", "").strip().rstrip("/")
cors_origins = [
    origin.strip().rstrip("/")
    for origin in os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    if origin.strip()
]
if frontend_url and frontend_url not in cors_origins:
    cors_origins.append(frontend_url)
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(auth_router)
app.include_router(detection_router)
app.include_router(contacts_router)


@app.on_event("startup")
def startup_seed():
    db = next(get_db())
    try:
        demo = db.query(User).filter(User.email == "demo@scamshield.local").first()
        if not demo:
            demo = User(name="Demo Senior", email="demo@scamshield.local", phone="+91 98765 43210",
                        password_hash=hash_password("Demo@12345"), protection_enabled=True)
            db.add(demo)
            db.commit()
            db.refresh(demo)
        if not db.query(TrustedContact).filter(TrustedContact.user_id == demo.id).first():
            db.add(TrustedContact(user_id=demo.id, name="Demo Family Contact",
                                  phone="+91 91234 56780", consent=True))
        samples = [
            ("Normal bank account inquiry.", 8, "LOW", ["No scam stage detected"], "No alert"),
            ("A caller said they were from cyber crime and asked me to stay on the line.",
             35, "MODERATE", ["Authority impersonation", "Isolation"], "No alert"),
            ("This is a CBI investigation. You will be arrested. Do not tell anyone. Transfer money now.",
             100, "CRITICAL", ["Authority impersonation", "Threats and accusations", "Isolation",
                                "Urgency", "Payment demands"], "Warning"),
        ]
        if db.query(DetectionRecord).filter(DetectionRecord.user_id == demo.id).count() == 0:
            for index, (summary, score, level, patterns, status) in enumerate(samples):
                db.add(DetectionRecord(
                    user_id=demo.id, transcript=summary, summary=summary, score=score,
                    risk_level=level, patterns=json.dumps(patterns),
                    matches=json.dumps([{"phrase": summary, "category": "Demo record",
                                         "explanation": "This is realistic synthetic demo data."}]),
                    alert_status=status,
                    created_at=datetime.utcnow() - timedelta(days=2-index),
                ))
        if db.query(Alert).filter(Alert.user_id == demo.id).count() == 0:
            db.add(Alert(user_id=demo.id, contact_name="Demo Family Contact",
                         contact_phone="+91 91234 56780", risk_level="CRITICAL",
                         patterns="Authority impersonation, Threats and accusations, Payment demands",
                         reason="Synthetic high-risk digital arrest scam conversation.",
                         status="Simulated - not delivered",
                         created_at=datetime.utcnow() - timedelta(hours=3)))
        db.commit()
    finally:
        db.close()


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "ScamShield API"}


@app.get("/api/dashboard")
def dashboard(db: Session = Depends(get_db), user: User = Depends(current_user)):
    records = db.query(DetectionRecord).filter(DetectionRecord.user_id == user.id).order_by(
        DetectionRecord.created_at.desc()).all()
    alerts = db.query(Alert).filter(Alert.user_id == user.id).order_by(Alert.created_at.desc()).all()
    contacts = db.query(TrustedContact).filter(TrustedContact.user_id == user.id).all()
    latest = records[0] if records else None
    suspicious = sum(1 for r in records if r.risk_level in ("MODERATE", "HIGH", "CRITICAL"))
    return {
        "name": user.name,
        "protection_enabled": user.protection_enabled,
        "monitoring": False,
        "risk_score": latest.score if latest else 0,
        "risk_level": latest.risk_level if latest else "LOW",
        "total_suspicious": suspicious,
        "total_alerts": len(alerts),
        "trusted_contact_status": f"{len(contacts)} contact(s) configured",
        "recent_alerts": [{"risk_level": a.risk_level, "created_at": a.created_at.isoformat(),
                           "status": a.status} for a in alerts[:5]],
        "activity": [{"type": "Detection", "summary": r.summary,
                      "created_at": r.created_at.isoformat()} for r in records[:6]],
    }


@app.post("/api/settings/protection")
def toggle_protection(enabled: bool, db: Session = Depends(get_db), user: User = Depends(current_user)):
    user.protection_enabled = enabled
    db.commit()
    return {"protection_enabled": enabled}
