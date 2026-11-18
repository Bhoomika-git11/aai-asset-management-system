@echo off
title AAI Asset Manager - Development Local Server
echo ===================================================
echo   Starting AAI Asset Manager (Dev Mode)
echo ===================================================
echo.
echo Launching Backend Server on http://localhost:5000...
start "AAI Backend API (Port 5000)" cmd /k "cd /d %~dp0 && npm run dev --prefix server"

echo Launching Frontend Client on http://localhost:5173...
start "AAI Frontend Client (Port 5173)" cmd /k "cd /d %~dp0 && npm run dev --prefix client"

echo.
echo Application is starting up!
echo - Access UI at:  http://localhost:5173
echo - Access API at: http://localhost:5000
echo.
pause
