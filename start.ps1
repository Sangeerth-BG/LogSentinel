# IBM Security LogSentinel - PowerShell Launch Script
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host "      IBM Security LogSentinel Platform Launcher" -ForegroundColor White
Write-Host "========================================================" -ForegroundColor Cyan
Write-Host ""

$RootPath = Split-Path -Parent $MyInvocation.MyCommand.Path

# 1. Start Backend
Write-Host "[1/3] Starting FastAPI Backend on http://127.0.0.1:8000..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$RootPath\backend'; python -m uvicorn main:app --host 127.0.0.1 --port 8000"

Start-Sleep -Seconds 2

# 2. Start Frontend
Write-Host "[2/3] Starting React Frontend on http://127.0.0.1:5173..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$RootPath\frontend'; npm run dev -- --host 127.0.0.1 --port 5173"

Start-Sleep -Seconds 3

# 3. Open Browser
Write-Host "[3/3] Opening Web Portal in Default Browser..." -ForegroundColor Green
Start-Process "http://127.0.0.1:5173"

Write-Host ""
Write-Host "LogSentinel is now running!" -ForegroundColor Cyan
Write-Host "Web Portal:  http://127.0.0.1:5173" -ForegroundColor White
Write-Host "Backend API: http://127.0.0.1:8000" -ForegroundColor White
Write-Host "Swagger Doc: http://127.0.0.1:8000/docs" -ForegroundColor White
