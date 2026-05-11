@echo off
echo ============================================
echo  DigiLung - Installing Dependencies
echo ============================================

echo.
echo [1/2] Installing Backend dependencies...
cd backend
call npm install
cd ..

echo.
echo [2/2] Installing Frontend dependencies...
cd frontend
call npm install
cd ..

echo.
echo ============================================
echo  Installation Complete!
echo  Run start.bat to launch DigiLung
echo ============================================
pause
