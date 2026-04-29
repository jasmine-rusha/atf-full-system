"""
Predictions router — run ML predictions, history, alerts, comparison.
"""
from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session
from sqlalchemy import func

from database import get_db
from models.models import Prediction, ThreatAlert
from services.auth_service import get_current_user
from services.ml_service import MLService

router = APIRouter()


# ── SCHEMAS ──────────────────────────────────────────────────
class PredictionRequest(BaseModel):
    model_name:          str
    # NSL-KDD derived network traffic features
    duration:            float = Field(0,  ge=0,  description="Connection duration in seconds")
    protocol_type:       str   = Field("tcp", description="tcp | udp | icmp")
    src_bytes:           float = Field(0,  ge=0,  description="Bytes from src to dst")
    dst_bytes:           float = Field(0,  ge=0,  description="Bytes from dst to src")
    land:                int   = Field(0,  ge=0, le=1, description="1 if src==dst host/port")
    wrong_fragment:      int   = Field(0,  ge=0)
    urgent:              int   = Field(0,  ge=0)
    hot:                 int   = Field(0,  ge=0, description="Hot indicators count")
    num_failed_logins:   int   = Field(0,  ge=0)
    logged_in:           int   = Field(1,  ge=0, le=1)
    num_compromised:     int   = Field(0,  ge=0)
    root_shell:          int   = Field(0,  ge=0, le=1)
    su_attempted:        int   = Field(0,  ge=0, le=1)
    num_root:            int   = Field(0,  ge=0)
    num_file_creations:  int   = Field(0,  ge=0)
    num_shells:          int   = Field(0,  ge=0)
    num_access_files:    int   = Field(0,  ge=0)
    num_outbound_cmds:   int   = Field(0,  ge=0)
    is_host_login:       int   = Field(0,  ge=0, le=1)
    is_guest_login:      int   = Field(0,  ge=0, le=1)

class FeedbackRequest(BaseModel):
    feedback:           str  # correct | incorrect | unsure
    is_false_positive:  bool = False


# ── ROUTES ───────────────────────────────────────────────────
@router.post("/predict", summary="Run attack prediction with selected model")
def predict(
    req: PredictionRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    proto_enc = {"tcp": 0.0, "udp": 1.0, "icmp": 2.0}.get(req.protocol_type, 0.0)
    features = [
        req.duration,          req.src_bytes,         req.dst_bytes,
        float(req.land),       float(req.wrong_fragment), float(req.urgent),
        float(req.hot),        float(req.num_failed_logins), float(req.logged_in),
        float(req.num_compromised), float(req.root_shell),  float(req.su_attempted),
        float(req.num_root),   float(req.num_file_creations), float(req.num_shells),
        float(req.num_access_files), float(req.num_outbound_cmds),
        float(req.is_host_login), float(req.is_guest_login), proto_enc,
    ]

    try:
        result = MLService.predict(features, req.model_name)
    except Exception as e:
        raise HTTPException(500, f"Prediction failed: {str(e)}")

    pred = Prediction(
        user_id=current_user.id,
        model_used=result["model_used"],
        model_type=result["model_type"],
        input_features=req.dict(),
        predicted_attack=result["predicted_attack"],
        confidence=result["confidence"],
        severity=result["severity"],
        risk_score=result["risk_score"],
        explanation=result["explanation"],
        recommendations=result["recommendations"],
    )
    db.add(pred)

    if result["severity"] in ("HIGH", "CRITICAL"):
        alert = ThreatAlert(
            alert_type="PREDICTION_ALERT",
            message=(
                f"[{result['severity']}] {result['predicted_attack']} detected by "
                f"{result['model_used']} — confidence {result['confidence']*100:.1f}%, "
                f"risk score {result['risk_score']*100:.0f}%"
            ),
            severity=result["severity"],
            source=result["model_used"],
            metadata={
                "prediction_id":   None,
                "attack_type":     result["predicted_attack"],
                "model_type":      result["model_type"],
                "confidence":      result["confidence"],
            },
        )
        db.add(alert)

    db.commit()
    db.refresh(pred)
    result["prediction_id"] = pred.id
    result["created_at"] = pred.created_at.isoformat()
    return result


@router.get("/history", summary="Get prediction history")
def history(
    limit:      int = Query(50, ge=1, le=500),
    offset:     int = Query(0,  ge=0),
    severity:   Optional[str] = None,
    model_type: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(Prediction).filter(Prediction.user_id == current_user.id)
    if severity:   q = q.filter(Prediction.severity   == severity)
    if model_type: q = q.filter(Prediction.model_type == model_type)
    total = q.count()
    items = q.order_by(Prediction.created_at.desc()).offset(offset).limit(limit).all()
    return {
        "total":  total,
        "offset": offset,
        "limit":  limit,
        "items": [_pred_dict(p) for p in items],
    }


@router.get("/history/{pred_id}", summary="Get single prediction details")
def get_prediction(pred_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    pred = db.query(Prediction).filter(Prediction.id == pred_id, Prediction.user_id == current_user.id).first()
    if not pred:
        raise HTTPException(404, "Prediction not found")
    return _pred_dict(pred, full=True)


@router.patch("/history/{pred_id}/feedback", summary="Submit feedback on a prediction")
def submit_feedback(
    pred_id: int,
    req: FeedbackRequest,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    pred = db.query(Prediction).filter(Prediction.id == pred_id, Prediction.user_id == current_user.id).first()
    if not pred:
        raise HTTPException(404, "Prediction not found")
    if req.feedback not in ("correct", "incorrect", "unsure"):
        raise HTTPException(400, "feedback must be: correct | incorrect | unsure")
    pred.feedback = req.feedback
    pred.is_false_positive = req.is_false_positive
    db.commit()
    return {"message": "Feedback recorded"}


@router.get("/alerts", summary="Get threat alerts")
def get_alerts(
    unread_only: bool = False,
    limit: int = Query(30, ge=1, le=200),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(ThreatAlert)
    if unread_only:
        q = q.filter(ThreatAlert.is_read == False)
    alerts = q.order_by(ThreatAlert.created_at.desc()).limit(limit).all()
    return [_alert_dict(a) for a in alerts]


@router.patch("/alerts/{alert_id}/read", summary="Mark alert as read")
def mark_alert_read(alert_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    alert = db.query(ThreatAlert).filter(ThreatAlert.id == alert_id).first()
    if not alert:
        raise HTTPException(404, "Alert not found")
    alert.is_read = True
    db.commit()
    return {"message": "Marked as read"}


@router.post("/alerts/mark-all-read", summary="Mark all alerts as read")
def mark_all_read(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    db.query(ThreatAlert).filter(ThreatAlert.is_read == False).update({"is_read": True})
    db.commit()
    return {"message": "All alerts marked as read"}


@router.get("/compare", summary="Compare Classical ML vs GenAI prediction stats")
def compare_models(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    all_preds = db.query(Prediction).order_by(Prediction.created_at.desc()).limit(500).all()
    def summarise(items):
        if not items:
            return {"count": 0, "avg_confidence": 0, "avg_risk": 0, "attack_breakdown": {}}
        breakdown = {}
        for p in items:
            breakdown[p.predicted_attack] = breakdown.get(p.predicted_attack, 0) + 1
        return {
            "count":           len(items),
            "avg_confidence":  round(sum(p.confidence  for p in items) / len(items), 4),
            "avg_risk":        round(sum(p.risk_score  for p in items) / len(items), 4),
            "attack_breakdown": breakdown,
        }
    classical  = [p for p in all_preds if p.model_type == "Classical ML"]
    generative = [p for p in all_preds if p.model_type == "Generative AI"]
    return {
        "classical":  {"type": "Classical ML",   **summarise(classical)},
        "generative": {"type": "Generative AI",  **summarise(generative)},
    }


# ── HELPERS ──────────────────────────────────────────────────
def _pred_dict(p: Prediction, full=False) -> dict:
    d = {
        "id":               p.id,
        "model_used":       p.model_used,
        "model_type":       p.model_type,
        "predicted_attack": p.predicted_attack,
        "confidence":       p.confidence,
        "severity":         p.severity,
        "risk_score":       p.risk_score,
        "is_false_positive": p.is_false_positive,
        "feedback":         p.feedback,
        "created_at":       p.created_at.isoformat() if p.created_at else None,
    }
    if full:
        d["explanation"]     = p.explanation
        d["recommendations"] = p.recommendations
        d["input_features"]  = p.input_features
    return d


def _alert_dict(a: ThreatAlert) -> dict:
    return {
        "id":         a.id,
        "alert_type": a.alert_type,
        "message":    a.message,
        "severity":   a.severity,
        "source":     a.source,
        "is_read":    a.is_read,
        "created_at": a.created_at.isoformat() if a.created_at else None,
    }
