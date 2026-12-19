from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database.db import get_db
from app.database.models import User, TrustedContact, Alert
from app.schemas.schemas import ContactRequest, NotificationRequest
from app.utils.security import current_user

router = APIRouter(prefix="/api", tags=["trusted contacts"])


@router.get("/contacts")
def list_contacts(db: Session = Depends(get_db), user: User = Depends(current_user)):
    return [{"id": c.id, "name": c.name, "phone": c.phone, "consent": c.consent} for c in
            db.query(TrustedContact).filter(TrustedContact.user_id == user.id).all()]


@router.post("/contacts")
def add_contact(data: ContactRequest, db: Session = Depends(get_db), user: User = Depends(current_user)):
    contact = TrustedContact(user_id=user.id, name=data.name.strip(), phone=data.phone.strip(), consent=data.consent)
    db.add(contact)
    db.commit()
    db.refresh(contact)
    return {"id": contact.id, "name": contact.name, "phone": contact.phone, "consent": contact.consent}


@router.delete("/contacts/{contact_id}")
def delete_contact(contact_id: int, db: Session = Depends(get_db), user: User = Depends(current_user)):
    contact = db.query(TrustedContact).filter(TrustedContact.id == contact_id,
                                               TrustedContact.user_id == user.id).first()
    if not contact:
        raise HTTPException(404, "Trusted contact not found")
    db.delete(contact)
    db.commit()
    return {"message": "Trusted contact removed"}


@router.post("/alerts/simulate")
def simulate_alert(data: NotificationRequest, db: Session = Depends(get_db),
                   user: User = Depends(current_user)):
    if not data.consent:
        raise HTTPException(400, "Explicit consent is required")
    contact = db.query(TrustedContact).filter(TrustedContact.id == data.contact_id,
                                               TrustedContact.user_id == user.id).first()
    if not contact:
        raise HTTPException(404, "Trusted contact not found")
    alert = Alert(user_id=user.id, contact_name=contact.name, contact_phone=contact.phone,
                  risk_level=data.risk_level, patterns=", ".join(data.patterns), reason=data.reason,
                  status="Simulated - not delivered")
    db.add(alert)
    db.commit()
    db.refresh(alert)
    return {"message": "Demo alert created. No real SMS or WhatsApp message was sent.",
            "alert": {"id": alert.id, "status": alert.status, "created_at": alert.created_at.isoformat(),
                      "risk_level": alert.risk_level, "patterns": alert.patterns}}


@router.get("/alerts")
def alerts(db: Session = Depends(get_db), user: User = Depends(current_user)):
    rows = db.query(Alert).filter(Alert.user_id == user.id).order_by(Alert.created_at.desc()).all()
    return [{"id": r.id, "contact_name": r.contact_name, "risk_level": r.risk_level,
             "patterns": r.patterns, "reason": r.reason, "status": r.status,
             "created_at": r.created_at.isoformat()} for r in rows]
