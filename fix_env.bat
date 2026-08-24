@echo off
echo === AA Invent - Setup complet ===

echo Arret des processus Python en cours...
taskkill /F /IM python.exe /T 2>nul
taskkill /F /IM pythonw.exe /T 2>nul
timeout /t 2 /nobreak >nul

echo Suppression de l'ancien environnement...
if exist env (
    rmdir /s /q env
)

echo Creation du nouvel environnement...
python -m venv env
if errorlevel 1 (
    echo ERREUR: Python non trouve. Verifiez votre installation Python.
    pause
    exit /b 1
)

echo Installation des packages...
env\Scripts\pip.exe install -r requirements_local.txt
if errorlevel 1 (
    echo ERREUR lors de l'installation des packages.
    pause
    exit /b 1
)

echo Demarrage du serveur Django...
start "Django Backend" cmd /k "cd /d "%~dp0" && env\Scripts\python.exe manage.py runserver"

echo Demarrage du frontend React...
start "React Frontend" cmd /k "cd /d "%~dp0frontend" && npm run dev"

echo === Serveurs demarres! ===
echo Backend: http://127.0.0.1:8000
echo Frontend: http://localhost:5173
