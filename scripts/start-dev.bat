@echo off
REM Levanta backend y frontend en ventanas separadas (Windows CMD).
REM Uso: scripts\start-dev.bat

set ROOT=%~dp0..
cd /d "%ROOT%"

if not exist "backend\.env" (
  echo AVISO: Falta backend\.env
  if exist "backend\.env.example" copy "backend\.env.example" "backend\.env"
)

if not exist "frontend\.env" (
  if exist "frontend\.env.example" copy "frontend\.env.example" "frontend\.env"
)

if not exist "frontend\node_modules" (
  echo Instalando dependencias del frontend...
  cd frontend
  call npm ci
  cd ..
)

if not exist "whisper-service\.venv\Scripts\python.exe" (
  if exist "whisper-service\instalar.bat" (
    echo [start-dev] Instalando dependencias de whisper-service por primera vez...
    call "whisper-service\instalar.bat"
  )
)

REM Gradle 8.12 no soporta Java 25: si no hay JAVA_HOME, usar un JDK 21 instalado.
if not defined JAVA_HOME (
  for /d %%D in ("C:\Program Files\Java\jdk-21*" "C:\Program Files\Eclipse Adoptium\jdk-21*") do set "JAVA_HOME=%%~D"
)
echo [start-dev] Java del backend: %JAVA_HOME%
echo [start-dev] Arrancando backend (Spring Boot, puerto 8080)...
start "Consultorio Backend" cmd /k "cd /d \"%ROOT%\backend\" && gradlew.bat bootRun"
echo [start-dev] Arrancando frontend (Vite, puerto 5173)...
start "Consultorio Frontend" cmd /k "cd /d \"%ROOT%\frontend\" && npm run dev"

REM Dictado por voz local: solo si ya se ejecuto whisper-service\instalar.bat
if exist "whisper-service\.venv\Scripts\python.exe" (
  echo [start-dev] Arrancando whisper ^(dictado por voz, puerto 8001^)...
  start "Consultorio Whisper" cmd /k "cd /d \"%ROOT%\whisper-service\" && iniciar.bat"
) else (
  echo [start-dev] AVISO: whisper-service no esta instalado ^(ejecute whisper-service\instalar.bat para el dictado por voz^).
)

echo.
echo API:  http://localhost:8080/consultorio/
echo UI:   http://localhost:5173
echo Cierra las ventanas de consola para detener cada servicio.
