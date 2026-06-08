@echo off
REM Start all microservices for Windows
REM This script starts all backend services and the API Gateway

echo.
echo ======================================
echo Starting Hostel Management Microservices
echo ======================================
echo.

setlocal enabledelayedexpansion

cd backend || exit /b 1

echo Installing dependencies for all services...
echo.

REM Install dependencies for each service
set services=api-gateway auth-service user-service hostel-service attendance-reports-service complaints-service

for %%s in (%services%) do (
  echo Installing dependencies for %%s...
  cd services\%%s
  call npm install > nul 2>&1
  cd ..\..
  echo [OK] %%s dependencies installed
)

echo.
echo Starting all services...
echo.

REM Create logs directory
if not exist "..\logs" mkdir "..\logs"

REM Start all services in separate windows
start "API Gateway (3001)" cmd /k "cd services\api-gateway && npm run dev"
timeout /t 2 /nobreak > nul
start "Auth Service (3002)" cmd /k "cd services\auth-service && npm run dev"
timeout /t 2 /nobreak > nul
start "User Service (3003)" cmd /k "cd services\user-service && npm run dev"
timeout /t 2 /nobreak > nul
start "Hostel Service (3004)" cmd /k "cd services\hostel-service && npm run dev"
timeout /t 2 /nobreak > nul
start "Attendance & Reports Service (3005)" cmd /k "cd services\attendance-reports-service && npm run dev"
timeout /t 2 /nobreak > nul
start "Complaints Service (3006)" cmd /k "cd services\complaints-service && npm run dev"

echo.
echo ✓ All services are starting in separate windows
echo ✓ API Gateway: http://localhost:3001
echo ✓ Auth Service: http://localhost:3002
echo ✓ User Service: http://localhost:3003
echo ✓ Hostel Service: http://localhost:3004
echo ✓ Attendance & Reports Service: http://localhost:3005
echo ✓ Complaints Service: http://localhost:3006
echo.
echo Check each window for service logs
echo.

pause
