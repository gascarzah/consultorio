"""Configuración del servicio. Lee variables de entorno y, si existe, el archivo .env."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent


def _cargar_env(ruta: Path) -> None:
    """Carga KEY=VALUE de un .env sin pisar variables ya definidas en el entorno."""
    if not ruta.exists():
        return
    for linea in ruta.read_text(encoding="utf-8").splitlines():
        linea = linea.strip()
        if not linea or linea.startswith("#") or "=" not in linea:
            continue
        clave, valor = linea.split("=", 1)
        os.environ.setdefault(clave.strip(), valor.strip())


def _bool(valor: str, defecto: bool) -> bool:
    if valor == "":
        return defecto
    return valor.strip().lower() in ("1", "true", "si", "sí", "yes", "on")


def _entero(valor: str, defecto: int) -> int:
    try:
        return int(valor)
    except ValueError:
        return defecto


def _decimal(valor: str, defecto: float) -> float:
    try:
        return float(valor)
    except ValueError:
        return defecto


@dataclass(frozen=True)
class Config:
    host: str
    port: int
    modelo: str
    dispositivo: str
    compute_type: str
    modelo_cpu_respaldo: str
    directorio_modelos: str | None
    idioma: str
    vad: bool
    beam_size: int
    max_audio_mb: int
    api_key: str
    prompt_inicial: str
    lexico: bool
    confianza_palabras: bool
    umbral_confianza: float


def _leer_prompt() -> str:
    ruta = RAIZ / "vocabulario.txt"
    if not ruta.exists():
        return ""
    # Whisper solo admite ~224 tokens de prompt: se recorta para no pasarse.
    return ruta.read_text(encoding="utf-8").strip()[:700]


def cargar_config() -> Config:
    _cargar_env(RAIZ / ".env")
    env = os.environ.get
    return Config(
        host=env("WHISPER_HOST", "127.0.0.1"),
        port=_entero(env("WHISPER_PORT", "8001"), 8001),
        modelo=env("WHISPER_MODEL", "large-v3"),
        dispositivo=env("WHISPER_DEVICE", "auto").lower(),
        compute_type=env("WHISPER_COMPUTE_TYPE", "auto").lower(),
        modelo_cpu_respaldo=env("WHISPER_CPU_FALLBACK_MODEL", "small"),
        directorio_modelos=env("WHISPER_MODEL_DIR") or None,
        idioma=env("WHISPER_LANGUAGE", "es").lower(),
        vad=_bool(env("WHISPER_VAD", ""), True),
        beam_size=_entero(env("WHISPER_BEAM_SIZE", "5"), 5),
        max_audio_mb=_entero(env("WHISPER_MAX_AUDIO_MB", "15"), 15),
        api_key=env("WHISPER_API_KEY", ""),
        prompt_inicial=_leer_prompt(),
        lexico=_bool(env("WHISPER_LEXICO", ""), True),
        confianza_palabras=_bool(env("WHISPER_CONFIANZA_PALABRAS", ""), True),
        # Valor inicial, no calibrado: ajustarlo con dictados reales.
        umbral_confianza=_decimal(env("WHISPER_UMBRAL_CONFIANZA", "0.5"), 0.5),
    )
