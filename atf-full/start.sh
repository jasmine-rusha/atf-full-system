#!/bin/bash
set -e
RED='\033[0;31m'; CYAN='\033[0;36m'; GREEN='\033[0;32m'; NC='\033[0m'; BOLD='\033[1m'

echo ""
echo -e "${RED}${BOLD}╔══════════════════════════════════════════════════════╗${NC}"
echo -e "${RED}${BOLD}║   ATF — Adversarial Threat Forecasting System        ║${NC}"
echo -e "${RED}${BOLD}╚══════════════════════════════════════════════════════╝${NC}"
echo ""

# ── BACKEND ──────────────────────────────────────────────────
echo -e "${CYAN}▸ Setting up Python backend...${NC}"
cd backend

if [ ! -d "venv" ]; then
  python3 -m venv venv
  echo "  ✓ Virtual environment created"
fi

source venv/bin/activate
pip install -q --upgrade pip
pip install -q -r requirements.txt
echo -e "  ${GREEN}✓ Python dependencies installed${NC}"

echo -e "${CYAN}▸ Starting FastAPI backend on port 8000...${NC}"
uvicorn main:app --host 0.0.0.0 --port 8000 --reload &
BACKEND_PID=$!
echo -e "  ${GREEN}✓ Backend PID: $BACKEND_PID${NC}"

cd ..

# ── FRONTEND ─────────────────────────────────────────────────
echo ""
echo -e "${CYAN}▸ Setting up React frontend...${NC}"
cd frontend

if [ ! -d "node_modules" ]; then
  npm install --silent
  echo "  ✓ Node dependencies installed"
fi

echo -e "${CYAN}▸ Starting Vite dev server on port 5173...${NC}"
npm run dev &
FRONTEND_PID=$!
echo -e "  ${GREEN}✓ Frontend PID: $FRONTEND_PID${NC}"

cd ..

# ── READY ─────────────────────────────────────────────────────
sleep 3
echo ""
echo -e "${GREEN}${BOLD}╔══════════════════════════════════════════════════════╗${NC}"
echo -e "${GREEN}${BOLD}║   ✅ ATF System is running!                          ║${NC}"
echo -e "${GREEN}${BOLD}╠══════════════════════════════════════════════════════╣${NC}"
echo -e "${GREEN}║   Frontend  →  http://localhost:5173                 ║${NC}"
echo -e "${GREEN}║   Backend   →  http://localhost:8000                 ║${NC}"
echo -e "${GREEN}║   API Docs  →  http://localhost:8000/docs            ║${NC}"
echo -e "${GREEN}╠══════════════════════════════════════════════════════╣${NC}"
echo -e "${GREEN}║   Demo: click 'One-Click Demo Access' on login       ║${NC}"
echo -e "${GREEN}╚══════════════════════════════════════════════════════╝${NC}"
echo ""
echo -e "  Press ${RED}Ctrl+C${NC} to stop all services."
echo ""

trap "echo ''; echo -e '${RED}Stopping ATF services...${NC}'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM
wait
