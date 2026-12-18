@echo off
setlocal
cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
  echo No existe el entorno virtual. Ejecute primero instalar.bat
  exit /b 1
)

call ".venv\Scripts\activate.bat"
python -m app.main
endlocal
