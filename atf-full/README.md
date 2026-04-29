<<<<<<< HEAD
# cyber-security
=======
# 🛡️ ATF — Adversarial Threat Forecasting System
## Final Year Project: Cyber Attack Prediction — Classical ML vs Generative AI

---

## Quick Start

```bash
# 1. Extract and enter project
unzip atf-full-system.zip && cd atf-full

# 2. Make start script executable
chmod +x start.sh

# 3. Launch full system
./start.sh

# Frontend → http://localhost:5173
# Backend  → http://localhost:8000
# API Docs → http://localhost:8000/docs
```

**Demo login:** Click **"One-Click Demo Access"** on the login screen.

---

## Architecture

```
atf-full/
├── backend/                     ← FastAPI Python backend
│   ├── main.py                  ← App entry point + startup lifecycle
│   ├── database.py              ← SQLAlchemy engine (SQLite dev / PostgreSQL prod)
│   ├── requirements.txt
│   ├── Dockerfile
│   ├── models/
│   │   └── models.py            ← ORM: User, Prediction, Incident, ThreatAlert, ModelMetric
│   ├── routers/
│   │   ├── auth.py              ← /api/auth/* — register, login, demo, profile
│   │   ├── predictions.py       ← /api/predictions/* — predict, history, alerts, compare
│   │   ├── incidents.py         ← /api/incidents/* — full CRUD
│   │   ├── analytics.py         ← /api/analytics/* — dashboard data, threat summary
│   │   └── models.py            ← /api/models/* — metrics, available, retrain
│   └── services/
│       ├── auth_service.py      ← JWT (HS256) + bcrypt password hashing
│       └── ml_service.py        ← Train 8 classical + 5 GenAI models, inference engine
│
├── frontend/                    ← React 18 + Vite SPA
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── Dockerfile
│   ├── nginx.conf
│   └── src/
│       ├── main.jsx             ← ReactDOM root
│       ├── App.jsx              ← Router + PrivateRoute
│       ├── api/
│       │   └── client.js        ← Axios client with JWT interceptors + all API functions
│       ├── context/
│       │   ├── AuthContext.jsx  ← Login/logout state, JWT persistence
│       │   └── ToastContext.jsx ← Global toast notifications
│       ├── components/
│       │   ├── layout/
│       │   │   ├── Layout.jsx   ← Sidebar nav + main content outlet
│       │   │   └── Layout.module.css
│       │   └── ui/
│       │       ├── index.jsx    ← Page, StatCard, Table, Modal, Btn, Field, etc.
│       │       └── UI.module.css
│       ├── pages/
│       │   ├── LoginPage.jsx    ← Login / Register / Demo
│       │   ├── Dashboard.jsx    ← Stats + 4 Recharts charts + incident summary
│       │   ├── PredictPage.jsx  ← Model selector + 16-feature form + result display
│       │   ├── HistoryPage.jsx  ← Filterable prediction log with feedback
│       │   ├── AlertsPage.jsx   ← Real-time threat alerts with severity filtering
│       │   ├── IncidentsPage.jsx← Full CRUD incident management table + modal
│       │   ├── ModelsPage.jsx   ← Model cards + accuracy/F1/AUC bar chart
│       │   └── ComparePage.jsx  ← Radar, scatter, head-to-head ML vs GenAI
│       └── styles/
│           └── global.css       ← Design system tokens + global styles
│
├── docker-compose.yml           ← Full stack: db + backend + frontend
├── start.sh                     ← One-command dev startup
└── README.md
```

---

## ML Models

### Classical ML (8 models — trained on startup)
| Model | Notes |
|---|---|
| Random Forest | 150 trees, most robust |
| Gradient Boosting | 100 estimators, best classical balance |
| Support Vector Machine | RBF kernel, probability calibrated |
| Logistic Regression | L2 regularization, multinomial |
| Naive Bayes | Gaussian, fastest |
| K-Nearest Neighbors | k=7, distance weighted |
| Decision Tree | max_depth=12 |
| AdaBoost | 100 estimators |

### Generative AI (5 models — simulated)
| Model | Notes |
|---|---|
| GPT-Threat Analyzer | GPT-4 fine-tuned on CICIDS-2017+NSL-KDD |
| VAE Anomaly Detector | Variational Autoencoder, anomaly score threshold |
| Transformer IDS | 12-head BERT-style, best overall |
| GAN Threat Synthesizer | Conditional GAN for rare attack augmentation |
| LSTM Flow Predictor | Bidirectional LSTM on 60-step sequences |

> **Note:** GenAI models use simulated inference in this implementation.
> In production, replace `MLService.predict()` GenAI branch with real API calls
> (OpenAI, HuggingFace, or your custom trained model endpoints).

---

## Attack Types Detected

| Attack | Severity | Description |
|---|---|---|
| Normal | LOW | Benign baseline traffic |
| Probe | LOW | Port scan / reconnaissance |
| R2L | MEDIUM | Remote to local intrusion |
| U2R | MEDIUM | Privilege escalation |
| DoS | HIGH | Denial of Service flood |
| Brute Force | HIGH | Password guessing attack |
| Injection | HIGH | SQL / command injection |
| DDoS | CRITICAL | Distributed DoS |
| MitM | CRITICAL | Man-in-the-Middle |
| Ransomware | CRITICAL | Encryption malware |

---

## API Reference

```
# AUTH
POST   /api/auth/register          { username, email, password, role }
POST   /api/auth/login             form: username + password → JWT
POST   /api/auth/demo-login        → JWT (no credentials needed)
GET    /api/auth/me                → current user
PATCH  /api/auth/me                update profile
POST   /api/auth/change-password
GET    /api/auth/users             (admin only)

# PREDICTIONS
POST   /api/predictions/predict    { model_name, duration, src_bytes, ... }
GET    /api/predictions/history    ?severity=&model_type=&limit=&offset=
GET    /api/predictions/history/{id}
PATCH  /api/predictions/history/{id}/feedback  { feedback, is_false_positive }
GET    /api/predictions/alerts     ?unread_only=&limit=
PATCH  /api/predictions/alerts/{id}/read
POST   /api/predictions/alerts/mark-all-read
GET    /api/predictions/compare

# INCIDENTS
GET    /api/incidents/             ?status=&severity=&search=&limit=
POST   /api/incidents/             { title, attack_type, severity, ... }
GET    /api/incidents/{id}
PATCH  /api/incidents/{id}
DELETE /api/incidents/{id}
GET    /api/incidents/stats/summary

# ANALYTICS
GET    /api/analytics/dashboard
GET    /api/analytics/threat-summary

# MODELS
GET    /api/models/metrics
GET    /api/models/available
GET    /api/models/attack-labels
POST   /api/models/retrain         (admin only)
```

---

## Database Schema

```sql
users          — id, email, username, hashed_password, full_name, role, is_active, last_login
predictions    — id, user_id→users, model_used, model_type, input_features(JSON),
                 predicted_attack, confidence, severity, risk_score, explanation,
                 recommendations(JSON), is_false_positive, feedback
incidents      — id, title, description, attack_type, severity, status, priority,
                 source_ip, target_ip, port, protocol, assigned_to, resolution_notes, created_by→users
threat_alerts  — id, alert_type, message, severity, source, metadata(JSON), is_read
model_metrics  — id, model_name, model_type, accuracy, precision, recall, f1_score, auc_roc, training_time
```

---

## Production Deployment

```bash
# Using Docker Compose (PostgreSQL + FastAPI + React/Nginx)
docker-compose up --build -d

# View logs
docker-compose logs -f backend

# Stop
docker-compose down
```

**Environment variables for production (edit docker-compose.yml):**
- `DATABASE_URL` — PostgreSQL connection string
- `SECRET_KEY` — Long random JWT signing key
- `TOKEN_EXPIRE_HOURS` — Token validity (default 24)

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, React Router v6, Recharts, Axios |
| Styling | CSS Modules, IBM Plex Mono, Bebas Neue, Syne |
| Backend | Python 3.11, FastAPI, Uvicorn |
| ORM | SQLAlchemy 2.0 |
| Auth | JWT (python-jose), bcrypt (passlib) |
| ML | scikit-learn 1.4, NumPy |
| Database | SQLite (dev) / PostgreSQL 16 (prod) |
| DevOps | Docker, Docker Compose, Nginx |

---

*ATF — Adversarial Threat Forecasting System · Final Year Project · 2025–2026*
>>>>>>> a60cddae (initial commit)
