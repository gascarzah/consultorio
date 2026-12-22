#!/usr/bin/env bash
# Levanta backend (Spring Boot), frontend (Vite) y, si está instalado, whisper-service en paralelo.
# Uso: ./scripts/start-dev.sh   (desde la raíz del repo)

set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$ROOT_DIR/backend"
FRONTEND_DIR="$ROOT_DIR/frontend"

WHISPER_DIR="$ROOT_DIR/whisper-service"

BACKEND_PID=""
FRONTEND_PID=""
WHISPER_PID=""

log() { echo "[start-dev] $*"; }

cleanup() {
  echo ""
  log "Deteniendo servicios..."
  if [[ -n "$WHISPER_PID" ]] && kill -0 "$WHISPER_PID" 2>/dev/null; then
    log "Deteniendo whisper..."
    kill "$WHISPER_PID" 2>/dev/null || true
  fi
  if [[ -n "$FRONTEND_PID" ]] && kill -0 "$FRONTEND_PID" 2>/dev/null; then
    log "Deteniendo frontend..."
    kill "$FRONTEND_PID" 2>/dev/null || true
  fi
  if [[ -n "$BACKEND_PID" ]] && kill -0 "$BACKEND_PID" 2>/dev/null; then
    log "Deteniendo backend..."
    kill "$BACKEND_PID" 2>/dev/null || true
  fi
  wait 2>/dev/null || true
}

trap cleanup SIGINT SIGTERM
trap 'cleanup; exit 0' EXIT

if [[ ! -f "$BACKEND_DIR/.env" ]]; then
  echo "AVISO: No existe backend/.env — copia backend/.env.example y configura la BD."
  if [[ -f "$BACKEND_DIR/.env.example" ]]; then
    read -r -p "¿Crear backend/.env desde .env.example? [s/N] " ans
    if [[ "${ans,,}" == "s" || "${ans,,}" == "y" ]]; then
      cp "$BACKEND_DIR/.env.example" "$BACKEND_DIR/.env"
      echo "Creado backend/.env"
    fi
  fi
fi

if [[ ! -f "$FRONTEND_DIR/.env" ]] && [[ -f "$FRONTEND_DIR/.env.example" ]]; then
  cp "$FRONTEND_DIR/.env.example" "$FRONTEND_DIR/.env"
  echo "Creado frontend/.env desde .env.example"
fi

if [[ ! -x "$BACKEND_DIR/gradlew" ]]; then
  echo "Error: no se encuentra backend/gradlew ejecutable."
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "Error: npm no está en el PATH."
  exit 1
fi

if [[ ! -d "$FRONTEND_DIR/node_modules" ]]; then
  log "Instalando dependencias del frontend (npm ci)..."
  (cd "$FRONTEND_DIR" && npm ci)
fi

if [[ -d "$WHISPER_DIR" ]] && [[ ! -x "$WHISPER_DIR/.venv/Scripts/python.exe" ]] && [[ ! -x "$WHISPER_DIR/.venv/bin/python" ]]; then
  log "Instalando dependencias de whisper-service por primera vez..."
  if command -v cmd.exe >/dev/null 2>&1 && [[ -f "$WHISPER_DIR/instalar.bat" ]]; then
    (cd "$WHISPER_DIR" && cmd.exe //c instalar.bat) || log "AVISO: falló la instalación de whisper-service."
  elif command -v python3 >/dev/null 2>&1; then
    (
      cd "$WHISPER_DIR"
      python3 -m venv .venv
      .venv/bin/python -m pip install --upgrade pip
      .venv/bin/pip install -r requirements.txt
      command -v nvidia-smi >/dev/null 2>&1 && .venv/bin/pip install -r requirements-gpu.txt || true
      [[ ! -f .env && -f .env.example ]] && cp .env.example .env || true
    ) || log "AVISO: falló la instalación de whisper-service."
  else
    log "AVISO: no se encontró Python para instalar whisper-service."
  fi
fi

log "Arrancando backend (Spring Boot, puerto 8080)..."
(
  cd "$BACKEND_DIR"
  if [[ -f .env ]]; then
    set -a
    # shellcheck disable=SC1091
    source .env
    set +a
  fi
  # Gradle 8.12 no soporta Java 25: si no hay JAVA_HOME, usar un JDK 21 instalado.
  if [[ -z "${JAVA_HOME:-}" ]]; then
    for d in "/c/Program Files/Java"/jdk-21* "/c/Program Files/Eclipse Adoptium"/jdk-21*; do
      [[ -d "$d" ]] && export JAVA_HOME="$d"
    done
  fi
  log "Java del backend: ${JAVA_HOME:-java del PATH}"
  ./gradlew --no-daemon bootRun
) &
BACKEND_PID=$!

log "Arrancando frontend (Vite, puerto 5173)..."
(
  cd "$FRONTEND_DIR"
  npm run dev
) &
FRONTEND_PID=$!

# Dictado por voz local: solo si ya se ejecutó whisper-service/instalar.bat
WHISPER_PY=""
if [[ -x "$WHISPER_DIR/.venv/Scripts/python.exe" ]]; then
  WHISPER_PY="$WHISPER_DIR/.venv/Scripts/python.exe"
elif [[ -x "$WHISPER_DIR/.venv/bin/python" ]]; then
  WHISPER_PY="$WHISPER_DIR/.venv/bin/python"
fi
if [[ -n "$WHISPER_PY" ]]; then
  log "Arrancando whisper (dictado por voz, puerto 8001)..."
  (
    cd "$WHISPER_DIR"
    "$WHISPER_PY" -m app.main
  ) &
  WHISPER_PID=$!
else
  log "Whisper no instalado: se omite (ejecuta whisper-service/instalar.bat para el dictado por voz)."
fi

echo ""
echo "=========================================="
echo "  Consultorio — entorno de desarrollo"
echo "=========================================="
echo "  API:     http://localhost:8080/consultorio/"
echo "  UI:      http://localhost:5173"
if [[ -n "$WHISPER_PID" ]]; then
  echo "  Whisper: http://127.0.0.1:8001"
fi
echo "  Swagger: http://localhost:8080/consultorio/swagger-ui.html"
echo "=========================================="
echo "  Pulsa Ctrl+C para detener todo."
echo ""

wait
