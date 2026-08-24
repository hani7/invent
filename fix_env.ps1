Write-Host "=== AA Invent - Setup complet ===" -ForegroundColor Cyan

# 1. Supprimer l'ancien env cassé
if (Test-Path -Path "env") {
    Write-Host "Suppression de l'ancien environnement..." -ForegroundColor Yellow
    Remove-Item -Recurse -Force env
}

# 2. Créer un nouvel environnement
Write-Host "Creation du nouvel environnement virtuel..." -ForegroundColor Yellow
python -m venv env

# 3. Installer tous les packages
Write-Host "Installation des packages..." -ForegroundColor Yellow
.\env\Scripts\pip.exe install -r requirements_local.txt

# 4. Lancer les deux serveurs
Write-Host "Demarrage des serveurs..." -ForegroundColor Green
Start-Process cmd -ArgumentList '/k', "cd /d `"$PWD`" && env\Scripts\python.exe manage.py runserver" -WindowStyle Normal
Start-Process cmd -ArgumentList '/k', "cd /d `"$PWD\frontend`" && npm run dev" -WindowStyle Normal

Write-Host "=== Les deux serveurs demarrent dans de nouvelles fenetres ===" -ForegroundColor Green
