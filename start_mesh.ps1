Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "   Starting SentinelX Security Mesh" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

# Ensure pip dependencies (this assumes a global or active venv)
# For demo purposes we just run the scripts directly

Write-Host "1. Starting SentinelX Backend Orchestrator..." -ForegroundColor Green
Start-Process -FilePath "python" -ArgumentList "-m uvicorn app.main:app --host 127.0.0.1 --port 8000" -WorkingDirectory "d:\sentinelx\sentinelx-backend" -WindowStyle Minimized
Start-Sleep -Seconds 3

Write-Host "2. Starting Monitorix Connector Node..." -ForegroundColor Yellow
Start-Process -FilePath "python" -ArgumentList "monitorix_connector.py" -WorkingDirectory "d:\sentinelx\connectors\monitorix_connector"

Write-Host "3. Starting MI-AI Connector Node..." -ForegroundColor Yellow
Start-Process -FilePath "python" -ArgumentList "mi_ai_connector.py" -WorkingDirectory "d:\sentinelx\connectors\mi_ai_connector"

Write-Host "4. Starting RedRainbow Connector Node..." -ForegroundColor Yellow
Start-Process -FilePath "python" -ArgumentList "redrainbow_connector.py" -WorkingDirectory "d:\sentinelx\connectors\redrainbow_connector"

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "   Mesh is Online." -ForegroundColor Cyan
Write-Host "   Check the new terminal windows for logs." -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan
