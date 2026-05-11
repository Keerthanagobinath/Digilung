@echo off
echo ============================================
echo  DigiLung - Starting Application
echo ============================================
echo.

echo [1/2] Starting Backend on http://localhost:3001 ...
start "DigiLung Backend" cmd /k "cd /d "%~dp0backend" && npm start"

echo Waiting for backend to initialize...
timeout /t 3 /nobreak >nul

echo [2/2] Starting Frontend on http://localhost:5173 ...
start "DigiLung Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo Waiting for frontend to compile...
timeout /t 5 /nobreak >nul

echo.
echo ============================================
echo  DigiLung is running!
echo  FRONTEND (open this): http://localhost:5173
echo  Backend API:          http://localhost:3001
echo  Login: admin@digilung.com / admin123
echo ============================================
echo.
echo Opening browser...
start http://localhost:5173
pause
