"""
SQLAlchemy ORM models for the ATF system.
Tables: users, predictions, incidents, model_metrics, threat_alerts
"""

from sqlalchemy import (
    Column, Integer, String, Float, DateTime, Boolean,
    Text, JSON, ForeignKey, Index
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    username = Column(String(100), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=True)
    role = Column(String(50), default="analyst")  # admin | analyst | viewer
    is_active = Column(Boolean, default=True)
    last_login = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    predictions = relationship(
        "Prediction",
        back_populates="user",
        cascade="all, delete-orphan"
    )

    incidents = relationship(
        "Incident",
        back_populates="created_by_user"
    )

    def __repr__(self):
        return f"<User id={self.id} username={self.username} role={self.role}>"



class Prediction(Base):
    __tablename__ = "predictions"

    id = Column(Integer, primary_key=True, index=True)

    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False
    )

    model_used = Column(String(100), nullable=False)
    model_type = Column(String(50), nullable=False)  # Classical ML | Generative AI

    input_features = Column(JSON, nullable=False)

    predicted_attack = Column(String(100), nullable=False)
    confidence = Column(Float, nullable=False)

    severity = Column(String(20), nullable=False)  # LOW|MEDIUM|HIGH|CRITICAL
    risk_score = Column(Float, nullable=False)

    explanation = Column(Text, nullable=True)
    recommendations = Column(JSON, nullable=True)

    is_false_positive = Column(Boolean, default=False)

    feedback = Column(String(20), nullable=True)  # correct|incorrect|unsure

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    user = relationship("User", back_populates="predictions")

    __table_args__ = (
        Index("ix_pred_user_created", "user_id", "created_at"),
        Index("ix_pred_severity", "severity"),
    )



class Incident(Base):
    __tablename__ = "incidents"

    id = Column(Integer, primary_key=True, index=True)

    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)

    attack_type = Column(String(100), nullable=False)
    severity = Column(String(20), nullable=False)

    status = Column(String(30), default="open")  # open|investigating|resolved|closed

    priority = Column(Integer, default=2)  # 1=critical, 2=high, 3=medium, 4=low

    source_ip = Column(String(45), nullable=True)
    target_ip = Column(String(255), nullable=True)

    port = Column(Integer, nullable=True)
    protocol = Column(String(10), nullable=True)

    assigned_to = Column(String(100), nullable=True)

    resolution_notes = Column(Text, nullable=True)

    created_by = Column(Integer, ForeignKey("users.id"), nullable=False)

    resolved_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    created_by_user = relationship("User", back_populates="incidents")

    __table_args__ = (
        Index("ix_inc_status", "status"),
        Index("ix_inc_severity", "severity"),
    )



class ModelMetric(Base):
    __tablename__ = "model_metrics"

    id = Column(Integer, primary_key=True, index=True)

    model_name = Column(String(100), nullable=False)
    model_type = Column(String(50), nullable=False)

    accuracy = Column(Float)
    precision = Column(Float)
    recall = Column(Float)
    f1_score = Column(Float)
    auc_roc = Column(Float)

    training_time = Column(Float)

    dataset_size = Column(Integer)

    notes = Column(Text, nullable=True)

    trained_at = Column(DateTime(timezone=True), server_default=func.now())



class ThreatAlert(Base):
    __tablename__ = "threat_alerts"

    id = Column(Integer, primary_key=True, index=True)

    alert_type = Column(String(50), nullable=False)  # PREDICTION_ALERT | SYSTEM | THRESHOLD
    message = Column(Text, nullable=False)

    severity = Column(String(20), nullable=False)

    source = Column(String(100), nullable=True)

    # ❗ FIXED (metadata → alert_metadata)
    alert_metadata = Column(JSON, nullable=True)

    is_read = Column(Boolean, default=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())

    __table_args__ = (
        Index("ix_alert_read_created", "is_read", "created_at"),
    )