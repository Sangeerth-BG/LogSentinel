@echo off
title IBM Security LogSentinel Launcher
echo ========================================================
echo       IBM Security LogSentinel Platform Launcher
echo ========================================================
echo.

echo [1/3] Starting FastAPI Processing Backend on port 8000...
start "IBM LogSentinel - Backend (FastAPI)" cmd /k "cd /d %~dp0backend && python -m uvicorn main:app --host 127.0.0.1 --port 8000"

timeout /t 2 /nobreak >nul

echo [2/3] Starting Vite React Frontend on port 5173...
start "IBM LogSentinel - Frontend (React)" cmd /k "cd /d %~dp0frontend && npm run dev -- --host 127.0.0.1 --port 5173"

timeout /t 3 /nobreak >nul

echo [3/3] Opening IBM Security LogSentinel in your browser...
start http://127.0.0.1:5173

echo.
echo ========================================================
echo   System running successfully!
echo   Web Portal:   http://127.0.0.1:5173
echo   Backend API:  http://127.0.0.1:8000
echo   Swagger Docs: http://127.0.0.1:8000/docs
echo ========================================================
echo.
pause
