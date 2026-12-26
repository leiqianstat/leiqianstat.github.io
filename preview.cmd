@echo off
setlocal
cd /d "%~dp0"
set "PY=python"
if exist ".venv\Scripts\python.exe" set "PY=.venv\Scripts\python.exe"
"%PY%" build.py
if errorlevel 1 (
  echo Build failed. See README.md for setup.
  pause
  exit /b 1
)
start "" "_site\index.html"
