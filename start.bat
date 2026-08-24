@echo off
echo Starting Django Backend Server...
start "Django Backend" cmd /k ".\env\Scripts\activate && python manage.py runserver"

echo Starting React Frontend (Vite) Server...
start "React Frontend" cmd /k "cd frontend && npm run dev"

echo Both servers are starting in new windows!
