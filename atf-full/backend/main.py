"""
ATF — Adversarial Threat Forecasting System
FastAPI Backend Entry Point
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from database import engine, Base
from routers import auth, predictions, incidents, analytics, models as models_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: create DB tables + train ML models."""
    print("🛡️  ATF System starting up...")
    Base.metadata.create_all(bind=engine)
    print("✅ Database tables created")
    from services.ml_service import MLService
    MLService.train_all_models()
    # Seed demo incidents if DB is fresh
    from database import SessionLocal
    from models.models import Incident, User
    from services.auth_service import hash_password
    db = SessionLocal()
    if not db.query(User).filter(User.username == "demo_analyst").first():
        demo = User(username="demo_analyst", email="demo@atf.local",
                    hashed_password=hash_password("demo123"), role="admin")
        db.add(demo); db.commit(); db.refresh(demo)
        _seed_incidents(db, demo.id)
    db.close()
    yield
    print("🛑 ATF System shutting down.")


def _seed_incidents(db, user_id):
    from models.models import Incident
    samples = [
        {"title": "Outbound SYN flood detected on eth0", "attack_type": "DoS", "severity": "HIGH",
         "source_ip": "192.168.1.45", "target_ip": "10.0.0.1", "port": 80, "protocol": "tcp",
         "description": "Sustained SYN packets at 50k/s targeting web server.", "status": "open"},
        {"title": "Brute-force SSH attempts from external IP", "attack_type": "Brute Force", "severity": "HIGH",
         "source_ip": "45.33.32.156", "target_ip": "10.0.0.22", "port": 22, "protocol": "tcp",
         "description": "2,847 failed SSH login attempts over 10 minutes.", "status": "investigating"},
        {"title": "SQL injection payload in /api/login", "attack_type": "Injection", "severity": "CRITICAL",
         "source_ip": "203.0.113.42", "target_ip": "10.0.0.5", "port": 443, "protocol": "tcp",
         "description": "Classic UNION-based SQL injection detected in auth endpoint.", "status": "open"},
        {"title": "Port scan from unknown host", "attack_type": "Probe", "severity": "MEDIUM",
         "source_ip": "172.16.254.1", "target_ip": "10.0.0.0/24", "port": None, "protocol": "tcp",
         "description": "Sequential port scan across /24 subnet.", "status": "resolved"},
        {"title": "Ransomware C2 beacon detected", "attack_type": "Ransomware", "severity": "CRITICAL",
         "source_ip": "10.0.0.88", "target_ip": "185.220.101.1", "port": 443, "protocol": "tcp",
         "description": "Encrypted C2 traffic matching Cobalt Strike beacon profile.", "status": "open"},
    ]
    for s in samples:
        db.add(Incident(**s, created_by=user_id))
    db.commit()


app = FastAPI(
    title="ATF — Adversarial Threat Forecasting API",
    description="Cyber Attack Prediction: Classical ML vs Generative AI",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "http://localhost:8080", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router,           prefix="/api/auth",        tags=["🔐 Authentication"])
app.include_router(predictions.router,    prefix="/api/predictions",  tags=["🤖 Predictions"])
app.include_router(incidents.router,      prefix="/api/incidents",    tags=["🚨 Incidents"])
app.include_router(analytics.router,      prefix="/api/analytics",    tags=["📊 Analytics"])
app.include_router(models_router.router,  prefix="/api/models",       tags=["🔬 Models"])


@app.get("/", tags=["Health"])
def root():
    return {
        "system": "ATF — Adversarial Threat Forecasting",
        "status": "online",
        "version": "1.0.0",
        "docs": "/docs",
    }


@app.get("/health", tags=["Health"])
def health():
    return {"status": "healthy"}
