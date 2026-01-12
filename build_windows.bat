@echo off
chcp 65001 >nul 2>&1
title Base Station Inventory System - Build Tool

echo ================================================
echo   Build Tool for Base Station Inventory System
echo ================================================
echo.

REM Check Python
where python >nul 2>&1
if %errorlevel% neq 0 (
    echo [ERROR] Python not found. Please install Python 3.8+
    pause
    exit /b 1
)

echo [1/3] Installing dependencies...
python -m pip install flask flask-cors flask-sqlalchemy pyinstaller --quiet

echo [2/3] Building executable...
python -m PyInstaller --name="BaseStationSystem" --onedir --windowed --noconfirm --clean --add-data="static;static" --hidden-import=flask --hidden-import=flask_cors --hidden-import=flask_sqlalchemy --hidden-import=sqlalchemy.dialects.sqlite app.py

if %errorlevel% neq 0 (
    echo [ERROR] Build failed!
    pause
    exit /b 1
)

echo [3/3] Copying config files...
copy config.py "dist\BaseStationSystem\" >nul 2>&1
copy models.py "dist\BaseStationSystem\" >nul 2>&1
if not exist "dist\BaseStationSystem\data" mkdir "dist\BaseStationSystem\data"

echo.
echo ================================================
echo   BUILD SUCCESS!
echo ================================================
echo.
echo Output: dist\BaseStationSystem\
echo.
echo How to use:
echo   1. Go to dist\BaseStationSystem folder
echo   2. Double-click BaseStationSystem.exe
echo   3. Browser will open automatically
echo.
pause
