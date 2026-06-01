@echo off
setlocal enabledelayedexpansion

cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Install Node.js 20+ then run this file again.
  exit /b 1
)

where npm.cmd >nul 2>nul
if errorlevel 1 (
  echo npm is not available. Reinstall Node.js 20+ then run this file again.
  exit /b 1
)

set "PORT=3000"
if not "%~1"=="" set "PORT=%~1"

if not exist "node_modules\" (
  echo Installing dependencies...
  call npm.cmd install
  if errorlevel 1 exit /b 1
)

if not exist ".next\BUILD_ID" (
  echo Building for production...
  call npm.cmd run build
  if errorlevel 1 exit /b 1
)

echo Starting server on port %PORT% ...
set "NODE_ENV=production"
call npm.cmd run start -- -p %PORT%
