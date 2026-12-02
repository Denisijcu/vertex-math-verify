@echo off
REM Vertex Math Verify Studio - arranca la app en http://localhost:8790
REM Correr desde cualquier directorio. Cierra esta ventana para apagarla.
title Vertex Math Verify Studio
cd /d "%~dp0backend"
.venv\Scripts\python.exe app.py
pause
