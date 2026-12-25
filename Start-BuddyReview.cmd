@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>&1
if errorlevel 1 (
  start "" "review.html"
  exit /b
)
node desktop.cjs
if errorlevel 1 pause
