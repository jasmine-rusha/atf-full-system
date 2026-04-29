"""
Analytics router — dashboard aggregations and trend data.
"""
import random
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, cast, Date

from database import get_db
from models.models import Prediction, Incident, ThreatAlert
from services.auth_service import get_current_user

router = APIRouter()


@router.get("/dashboard", summary="Main dashboard aggregations")
def dashboard(db: Session = Depends(get_db), current_user=Depends(get_current_user)):

    # Headline stats
    total_predictions  = db.query(Prediction).count()
    total_incidents    = db.query(Incident).count()
    open_incidents     = db.query(Incident).filter(Incident.status == "open").count()
    unread_alerts      = db.query(ThreatAlert).filter(ThreatAlert.is_read == False).count()
    critical_incidents = db.query(Incident).filter(Incident.severity == "CRITICAL").count()
    critical_preds     = db.query(Prediction).filter(Prediction.severity == "CRITICAL").count()

    # Attack type distribution
    attack_dist = (
        db.query(Prediction.predicted_attack, func.count(Prediction.id).label("count"))
        .group_by(Prediction.predicted_attack)
        .order_by(func.count(Prediction.id).desc())
        .all()
    )

    # Severity distribution (predictions)
    sev_dist = (
        db.query(Prediction.severity, func.count(Prediction.id).label("count"))
        .group_by(Prediction.severity)
        .all()
    )

    # Model type comparison
    model_type_dist = (
        db.query(Prediction.model_type, func.count(Prediction.id).label("count"))
        .group_by(Prediction.model_type)
        .all()
    )

    # 14-day prediction trend
    today = datetime.utcnow().date()
    daily_trend = []
    for i in range(13, -1, -1):
        day_date = today - timedelta(days=i)
        day_label = day_date.strftime("%b %d")
        pred_count = db.query(Prediction).filter(
            func.date(Prediction.created_at) == day_date
        ).count()
        inc_count = db.query(Incident).filter(
            func.date(Incident.created_at) == day_date
        ).count()
        daily_trend.append({
            "date":        day_label,
            "predictions": pred_count,
            "incidents":   inc_count,
        })

    # Most used models
    top_models = (
        db.query(Prediction.model_used, func.count(Prediction.id).label("count"))
        .group_by(Prediction.model_used)
        .order_by(func.count(Prediction.id).desc())
        .limit(5)
        .all()
    )

    # Avg confidence and risk
    avg_conf = db.query(func.avg(Prediction.confidence)).scalar() or 0
    avg_risk = db.query(func.avg(Prediction.risk_score)).scalar() or 0

    return {
        "stats": {
            "total_predictions":  total_predictions,
            "total_incidents":    total_incidents,
            "open_incidents":     open_incidents,
            "unread_alerts":      unread_alerts,
            "critical_incidents": critical_incidents,
            "critical_predictions": critical_preds,
            "avg_confidence":     round(float(avg_conf), 4),
            "avg_risk_score":     round(float(avg_risk), 4),
        },
        "attack_distribution":    [{"name": a, "count": c} for a, c in attack_dist],
        "severity_distribution":  [{"severity": s, "count": c} for s, c in sev_dist],
        "model_type_distribution":[{"type": t, "count": c} for t, c in model_type_dist],
        "top_models":             [{"model": m, "count": c} for m, c in top_models],
        "daily_trend":            daily_trend,
    }


@router.get("/threat-summary", summary="Current threat level summary")
def threat_summary(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    recent_window = datetime.utcnow() - timedelta(hours=24)
    recent_preds  = db.query(Prediction).filter(Prediction.created_at >= recent_window).all()
    critical_24h  = sum(1 for p in recent_preds if p.severity == "CRITICAL")
    high_24h      = sum(1 for p in recent_preds if p.severity == "HIGH")

    if critical_24h >= 3:
        threat_level = "CRITICAL"
    elif critical_24h >= 1 or high_24h >= 5:
        threat_level = "HIGH"
    elif high_24h >= 1:
        threat_level = "MEDIUM"
    else:
        threat_level = "LOW"

    return {
        "threat_level":    threat_level,
        "predictions_24h": len(recent_preds),
        "critical_24h":    critical_24h,
        "high_24h":        high_24h,
        "generated_at":    datetime.utcnow().isoformat(),
    }
