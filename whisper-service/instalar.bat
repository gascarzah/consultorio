@echo off
setlocal
cd /d "%~dp0"

echo === whisper-service: instalacion ===

if not exist ".venv\Scripts\python.exe" (
  echo Creando entorno virtual .venv ...
  py -3.12 -m venv .venv 2>nul || python -m venv .venv
  if errorlevel 1 (
    echo ERROR: no se pudo crear el entorno virtual. Instale Python 3.10 o superior.
    exit /b 1
  )
)

call ".venv\Scripts\activate.bat"
python -m pip install --upgrade pip
pip install -r requirements.txt
if errorlevel 1 exit /b 1

where nvidia-smi >nul 2>nul
if %errorlevel%==0 (
  echo GPU NVIDIA detectada: instalando librerias CUDA ...
  pip install -r requirements-gpu.txt
  if errorlevel 1 exit /b 1
) else (
  echo No se detecto GPU NVIDIA: se usara la CPU ^(configure WHISPER_MODEL=small o medium^).
)

if not exist ".env" copy ".env.example" ".env" >nul

echo.
echo Listo. Para arrancar el servicio ejecute iniciar.bat
echo La primera vez descarga el modelo (large-v3 pesa unos 3 GB), requiere internet.
endlocal
