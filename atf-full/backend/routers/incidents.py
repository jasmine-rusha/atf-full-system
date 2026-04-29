"""
Incidents router — full CRUD for security incident management.
"""
from datetime import datetime
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from database import get_db
from models.models import Incident
from services.auth_service import get_current_user

router = APIRouter()

VALID_STATUSES   = {"open", "investigating", "resolved", "closed"}
VALID_SEVERITIES = {"LOW", "MEDIUM", "HIGH", "CRITICAL"}
VALID_ATTACKS    = {
    "DoS", "DDoS", "Probe", "R2L", "U2R",
    "Brute Force", "Injection", "MitM", "Ransomware", "Other"
}


# ── SCHEMAS ──────────────────────────────────────────────────
class IncidentCreate(BaseModel):
    title:            str = Field(..., min_length=5, max_length=255)
    description:      Optional[str] = None
    attack_type:      str
    severity:         str
    status:           str  = "open"
    priority:         int  = Field(2, ge=1, le=4)
    source_ip:        Optional[str] = None
    target_ip:        Optional[str] = None
    port:             Optional[int] = Field(None, ge=1, le=65535)
    protocol:         Optional[str] = None
    assigned_to:      Optional[str] = None

class IncidentUpdate(BaseModel):
    title:            Optional[str] = None
    description:      Optional[str] = None
    status:           Optional[str] = None
    severity:         Optional[str] = None
    priority:         Optional[int] = Field(None, ge=1, le=4)
    assigned_to:      Optional[str] = None
    resolution_notes: Optional[str] = None


# ── ROUTES ───────────────────────────────────────────────────
@router.get("/", summary="List incidents with optional filters")
def list_incidents(
    status:   Optional[str] = None,
    severity: Optional[str] = None,
    attack:   Optional[str] = None,
    search:   Optional[str] = None,
    limit:    int = Query(50, ge=1, le=500),
    offset:   int = Query(0,  ge=0),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    q = db.query(Incident)
    if status:   q = q.filter(Incident.status      == status)
    if severity: q = q.filter(Incident.severity    == severity)
    if attack:   q = q.filter(Incident.attack_type == attack)
    if search:   q = q.filter(Incident.title.ilike(f"%{search}%"))
    total  = q.count()
    items  = q.order_by(Incident.created_at.desc()).offset(offset).limit(limit).all()
    return {"total": total, "items": [_inc_dict(i) for i in items]}


@router.post("/", status_code=201, summary="Create new incident")
def create_incident(
    req: IncidentCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    _validate(req.severity, req.status, req.attack_type)
    inc = Incident(**req.dict(), created_by=current_user.id)
    db.add(inc); db.commit(); db.refresh(inc)
    return _inc_dict(inc)


@router.get("/stats/summary", summary="Incident statistics summary")
def incident_stats(db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    total       = db.query(Incident).count()
    open_       = db.query(Incident).filter(Incident.status == "open").count()
    invest      = db.query(Incident).filter(Incident.status == "investigating").count()
    resolved    = db.query(Incident).filter(Incident.status == "resolved").count()
    closed      = db.query(Incident).filter(Incident.status == "closed").count()
    critical    = db.query(Incident).filter(Incident.severity == "CRITICAL").count()
    high        = db.query(Incident).filter(Incident.severity == "HIGH").count()
    return {
        "total": total, "open": open_, "investigating": invest,
        "resolved": resolved, "closed": closed,
        "critical": critical, "high": high,
    }


@router.get("/{incident_id}", summary="Get single incident")
def get_incident(incident_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(404, "Incident not found")
    return _inc_dict(inc)


@router.patch("/{incident_id}", summary="Update incident")
def update_incident(
    incident_id: int,
    req: IncidentUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(404, "Incident not found")

    for field, val in req.dict(exclude_none=True).items():
        setattr(inc, field, val)

    # Auto-set resolved_at timestamp
    if req.status in ("resolved", "closed") and not inc.resolved_at:
        inc.resolved_at = datetime.utcnow()
    elif req.status in ("open", "investigating"):
        inc.resolved_at = None

    db.commit(); db.refresh(inc)
    return _inc_dict(inc)


@router.delete("/{incident_id}", summary="Delete incident")
def delete_incident(incident_id: int, db: Session = Depends(get_db), current_user=Depends(get_current_user)):
    inc = db.query(Incident).filter(Incident.id == incident_id).first()
    if not inc:
        raise HTTPException(404, "Incident not found")
    if current_user.role not in ("admin", "analyst"):
        raise HTTPException(403, "Insufficient permissions")
    db.delete(inc); db.commit()
    return {"message": f"Incident #{incident_id} deleted"}


# ── HELPERS ──────────────────────────────────────────────────
def _validate(severity=None, status=None, attack=None):
    if severity and severity not in VALID_SEVERITIES:
        raise HTTPException(400, f"severity must be one of {VALID_SEVERITIES}")
    if status and status not in VALID_STATUSES:
        raise HTTPException(400, f"status must be one of {VALID_STATUSES}")


def _inc_dict(i: Incident) -> dict:
    return {
        "id":               i.id,
        "title":            i.title,
        "description":      i.description,
        "attack_type":      i.attack_type,
        "severity":         i.severity,
        "status":           i.status,
        "priority":         i.priority,
        "source_ip":        i.source_ip,
        "target_ip":        i.target_ip,
        "port":             i.port,
        "protocol":         i.protocol,
        "assigned_to":      i.assigned_to,
        "resolution_notes": i.resolution_notes,
        "created_by":       i.created_by,
        "resolved_at":      i.resolved_at.isoformat()  if i.resolved_at  else None,
        "created_at":       i.created_at.isoformat()   if i.created_at   else None,
        "updated_at":       i.updated_at.isoformat()   if i.updated_at   else None,
    }
