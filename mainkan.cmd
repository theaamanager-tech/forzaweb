@echo off
cd /d "%~dp0source"
where node >nul 2>nul || (
  echo Silvershard perlu Node.js 22.18 atau lebih baru.
  pause
  exit /b 1
)
node serve.mjs 4187 --open
if errorlevel 1 pause
