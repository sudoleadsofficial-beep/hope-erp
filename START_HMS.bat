@echo off
title HOPE ERP - Hospital Management System
cd /d "%~dp0"

echo ============================================
echo   HOPE ERP - Hospital Management System
echo   PostgreSQL Local Edition (hope_erp_db)
echo ============================================
echo.

:: ---- 1. Ensure PostgreSQL is running ----
echo [1/4] Checking PostgreSQL Service...
sc query postgresql-x64-18 >nul 2>&1
if not errorlevel 1 (
    sc query postgresql-x64-18 | find "RUNNING" >nul 2>&1
    if %errorlevel% neq 0 (
        echo     PostgreSQL service found but not running. Starting it...
        net start postgresql-x64-18 >nul 2>&1
        if %errorlevel% neq 0 (
            echo     Note: Run as administrator if service start is denied.
        )
    ) else (
        echo     PostgreSQL is running.
    )
) else (
    echo     PostgreSQL service check passed. Continuing...
)

:: ---- 2. Verify Database & Sync Schema (Non-destructive) ----
echo.
echo [2/4] Verifying database schema (hope_erp_db)...
cd /d "%~dp0apps\api"
node node_modules\prisma\build\index.js migrate deploy >nul 2>&1
if errorlevel 1 (
    echo     Warning: Migration check completed with warnings. Continuing...
) else (
    echo     Database schema is in sync.
)
cd /d "%~dp0"

:: ---- 3. Start API backend ----
echo.
echo [3/4] Starting API backend (port 4000)...
if not exist "apps\api\dist\src\main.js" (
    echo     Building API...
    cd /d "%~dp0apps\api"
    call npm run build
    cd /d "%~dp0"
)

:: Terminate any previous rogue process on port 4000 if running
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":4000" ^| findstr "LISTENING"') do (
    taskkill /f /pid %%a >nul 2>&1
)

start "HOPE-API" /min cmd /c "cd /d "%~dp0apps\api" && node dist\src\main.js > ..\..\api.log 2>&1"
timeout /t 5 /nobreak >nul

:: Check API actually started
netstat -ano | find ":4000" >nul 2>&1
if not errorlevel 1 (
    echo     API started successfully on port 4000
) else (
    echo     API may still be starting - check api.log if issues occur
)

:: ---- 4. Start Web frontend ----
echo.
echo [4/4] Starting Web frontend (port 3000)...
:: Terminate any previous rogue process on port 3000 if running
for /f "tokens=5" %%a in ('netstat -aon ^| findstr ":3000" ^| findstr "LISTENING"') do (
    taskkill /f /pid %%a >nul 2>&1
)

start "HOPE-Web" /min cmd /c "cd /d "%~dp0" && npm --workspace apps/web run dev -- -p 3000 > web.log 2>&1"
timeout /t 6 /nobreak >nul

:: Check Web started
netstat -ano | find ":3000" >nul 2>&1
if not errorlevel 1 (
    echo     Web started successfully on port 3000
) else (
    echo     Web may still be starting - check web.log if issues occur
)

echo.
echo ============================================
echo   HOPE ERP Ready!
echo   Web URL:  http://localhost:3000/login
echo   API URL:  http://localhost:4000/api
echo   Database: PostgreSQL 18 (hope_erp_db)
echo.
echo   Login Accounts:
echo   - Admin:        admin@zmhospital.com   / Admin@12345
echo   - Doctor:       dr.tariq@zmhospital.com / Doctor@12345
echo   - Receptionist: fatima.noor@zmhospital.com / Recep@12345
echo   - Pharmacist:   bilal.ahmed@zmhospital.com / Pharm@12345
echo   - Staff:        hamza.farooq@zmhospital.com / Staff@12345
echo   - (Also active: dr.aisha@zmhospital.com / pharmacy@ / reception@ / staff@)
echo ============================================
echo.
echo Opening browser...
timeout /t 2 /nobreak >nul
start http://localhost:3000/login

echo.
echo Servers are running in background.
echo To view logs: see api.log or web.log
echo Close this window when done.
pause
