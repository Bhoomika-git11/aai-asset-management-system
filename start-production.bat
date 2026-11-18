@echo off
title AAI Asset Manager - Production Host
echo ===================================================
echo   Starting AAI Asset Manager (Production Mode)
echo ===================================================
echo.
echo Step 1/2: Building Frontend Client...
cd /d %~dp0
call npm run build

echo.
echo Step 2/2: Starting Production Server on http://localhost:5000...
set NODE_ENV=production
node server/app.js
pause
