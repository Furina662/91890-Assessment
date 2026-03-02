@echo off
start "UE Rank Score Calculator Server" py py\transport.py
timeout /t 1 /nobreak >nul
start "" "http://localhost:9191/index.html"
