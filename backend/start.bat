@echo off
echo ============================================
echo   NEXUS AI Backend Startup
echo ============================================

REM Check if .env exists
if not exist .env (
  echo [WARN] No .env file found. Copying from .env.example ...
  copy .env.example .env
  echo [ACTION] Open backend\.env and set your GEMINI_API_KEY, then re-run this script.
  pause
  exit /b
)

REM Install dependencies if needed
echo [INFO] Checking Python dependencies ...
pip show fastapi >nul 2>&1 || pip install -r requirements.txt

echo [INFO] Starting FastAPI server on http://localhost:8000 ...
python -m uvicorn main:app --reload --port 8000
