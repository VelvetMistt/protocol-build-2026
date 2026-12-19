import json
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.database.db import get_db
from app.database.models import User, DetectionRecord
from app.detection.engine import analyze
from app.schemas.schemas import AnalysisRequest
from app.utils.security import current_user

router = APIRouter(prefix="/api", tags=["detection"])


@router.post("/analyze")
def analyze_transcript(data: AnalysisRequest, db: Session = Depends(get_db),
                       user: User = Depends(current_user)):
    result = analyze(data.transcript, data.signal_times)
    if not data.persist:
        return result

    record = DetectionRecord(
        user_id=user.id,
        transcript=data.transcript,
        summary=result["summary"],
        score=result["score"],
        risk_level=result["risk_level"],
        patterns=json.dumps(result["patterns"]),
        matches=json.dumps(result["matches"]),
        alert_status="Warning" if result["risk_level"] in ("HIGH", "CRITICAL") else "No alert",
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    result["record_id"] = record.id
    return result


@router.get("/history")
def history(db: Session = Depends(get_db), user: User = Depends(current_user)):
    records = db.query(DetectionRecord).filter(DetectionRecord.user_id == user.id).order_by(
        DetectionRecord.created_at.desc()).all()
    return [{
        "id": r.id, "created_at": r.created_at.isoformat(), "score": r.score,
        "risk_level": r.risk_level, "summary": r.summary,
        "patterns": json.loads(r.patterns), "alert_status": r.alert_status,
    } for r in records]


@router.delete("/history")
def clear_history(db: Session = Depends(get_db), user: User = Depends(current_user)):
    db.query(DetectionRecord).filter(DetectionRecord.user_id == user.id).delete()
    db.commit()
    return {"message": "Conversation and detection history cleared"}
