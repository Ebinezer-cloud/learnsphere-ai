@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Please install Node.js 18 or newer from https://nodejs.org & pause & exit /b)
start "" http://localhost:3000
node server.js
pause
