@echo off
REM Vertex Math Verify Studio - instala el backend (entorno propio, no toca paquetes globales)
REM Correr desde cualquier directorio.
cd /d "%~dp0backend"
REM Python 3.12: VMV_PYTHON si está definida; si no, D:\python312; si no, el lanzador "py -3.12".
set "PY=%VMV_PYTHON%"
if "%PY%"=="" if exist "D:\python312\python.exe" set "PY=D:\python312\python.exe"
if "%PY%"=="" set "PY=py -3.12"
if not exist .venv (
  %PY% -m venv .venv
)
.venv\Scripts\python.exe -m pip install --upgrade pip
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -c "import app; print('Backend OK, version', app.__version__)"
echo.
echo Listo. Arranca la app con iniciar.bat
pause
