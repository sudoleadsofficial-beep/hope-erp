@echo off
title ZM Hospital Management System - Demo Presentation Mode
cd /d "%~dp0"

echo ===================================================================
echo   ZM Hospital Management System - STANDALONE DEMO MODE
echo   Karachi Presentation Edition
echo ===================================================================
echo.
echo   * Standalone frontend demo running Next.js 15 + React 19
echo   * No SQL Server, Docker, or NestJS backend required
echo   * Preloaded with realistic Karachi hospital data (PKR currency)
echo   * Interactive: Patient CRUD, Appointments, Pharmacy & Billing
echo.
echo ===================================================================
echo.

echo Starting frontend web application...
echo The app will open at: http://localhost:3000
echo.

:: Launch default browser after 3 seconds
start "" /b cmd /c "timeout /t 4 /nobreak >nul && start http://localhost:3000"

:: Start the Next.js frontend
npm --workspace apps/web run dev
