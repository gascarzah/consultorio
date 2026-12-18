"""Motor de transcripción: envuelve faster-whisper (carga única, GPU con respaldo a CPU)."""

from __future__ import annotations

import logging
import math
import os
import sys
import re
import threading
import time
from dataclasses import dataclass, field
from pathlib import Path

from .config import RAIZ, Config
from .lexico import Lexico, clave

os.environ.setdefault("HF_HUB_DISABLE_SYMLINKS_WARNING", "1")
for _ruidoso in ("httpx", "httpx2", "httpcore", "huggingface_hub"):
    logging.getLogger(_ruidoso).setLevel(logging.WARNING)

log = logging.getLogger("whisper-service")

# Frases que Whisper suele inventar cuando el audio es silencio o ruido.
_ALUCINACIONES = (
    "subtitulos realizados por la comunidad de amara.org",
    "subtitulos por la comunidad de amara.org",
    "gracias por ver el video",
    "gracias por ver el video.",
    "suscribete al canal",
    "gracias por ver",
)


@dataclass
class Resultado:
    texto: str
    duracion_audio: float
    tiempo_proceso: float
    confianza: float | None
    idioma: str
    # Palabras con probabilidad menor al umbral, para que el profesional las revise.
    dudosas: list[dict] = field(default_factory=list)
    texto_sin_lexico: str = ""


_MAX_DUDOSAS = 15
_NO_PALABRA = re.compile(r"[^\w]+", re.UNICODE)


def _preparar_dlls_cuda() -> None:
    """En Windows, registra las carpetas bin de los paquetes nvidia-* instalados con pip."""
    if sys.platform != "win32":
        return
    try:
        import nvidia  # type: ignore[import-not-found]
    except ImportError:
        return
    for base in list(getattr(nvidia, "__path__", [])):
        for carpeta in Path(base).glob("*/bin"):
            try:
                os.add_dll_directory(str(carpeta))
            except (OSError, AttributeError):
                pass
            os.environ["PATH"] = str(carpeta) + os.pathsep + os.environ.get("PATH", "")


def _cuda_disponible() -> bool:
    try:
        import ctranslate2

        return ctranslate2.get_cuda_device_count() > 0
    except Exception:  # noqa: BLE001 - cualquier fallo significa "sin GPU"
        return False


def _compute_type_para(dispositivo: str, pedido: str) -> str:
    """Elige el tipo de cómputo. En 'auto' prefiere float16 y, si la GPU no lo soporta
    de forma eficiente (p. ej. Quadro P2000, arquitectura Pascal), usa int8."""
    if pedido != "auto":
        return pedido
    if dispositivo != "cuda":
        return "int8"
    try:
        import ctranslate2

        soportados = ctranslate2.get_supported_compute_types("cuda")
    except Exception:  # noqa: BLE001
        return "float16"
    for candidato in ("float16", "int8_float16", "int8_float32", "int8"):
        if candidato in soportados:
            return candidato
    return "float32"


def _sin_acentos(texto: str) -> str:
    import unicodedata

    normal = unicodedata.normalize("NFD", texto)
    return "".join(c for c in normal if unicodedata.category(c) != "Mn")


class Motor:
    def __init__(self, cfg: Config) -> None:
        self.cfg = cfg
        self._modelo = None
        self._lock = threading.Lock()  # una transcripción a la vez (no saturar la GPU)
        self.nombre_modelo = ""
        self.dispositivo = ""
        self.compute_type = ""
        self.respaldo_activo = False
        self.lexico = (
            Lexico.desde_archivos(RAIZ / "vocabulario.txt", RAIZ / "correcciones.txt") if cfg.lexico else None
        )

    @property
    def listo(self) -> bool:
        return self._modelo is not None

    def cargar(self) -> None:
        _preparar_dlls_cuda()
        cfg = self.cfg
        dispositivo = cfg.dispositivo
        if dispositivo == "auto":
            dispositivo = "cuda" if _cuda_disponible() else "cpu"
        compute = _compute_type_para(dispositivo, cfg.compute_type)
        modelo = cfg.modelo

        try:
            self._cargar_modelo(modelo, dispositivo, compute)
        except Exception as exc:  # noqa: BLE001
            if dispositivo != "cuda" or not cfg.modelo_cpu_respaldo:
                raise
            log.warning(
                "No se pudo usar la GPU (%s). Se carga '%s' en CPU como respaldo.",
                exc,
                cfg.modelo_cpu_respaldo,
            )
            self._cargar_modelo(cfg.modelo_cpu_respaldo, "cpu", "int8")
            self.respaldo_activo = True

    def _cargar_modelo(self, nombre: str, dispositivo: str, compute: str) -> None:
        from faster_whisper import WhisperModel

        log.info("Cargando modelo '%s' (%s, %s)...", nombre, dispositivo, compute)
        inicio = time.perf_counter()
        modelo = WhisperModel(
            nombre,
            device=dispositivo,
            compute_type=compute,
            download_root=self.cfg.directorio_modelos,
        )
        # Calentamiento: los errores de CUDA (DLL faltantes) aparecen aquí y no al cargar.
        import numpy as np

        segmentos, _ = modelo.transcribe(np.zeros(16000, dtype=np.float32), language="es")
        list(segmentos)
        self._modelo = modelo
        self.nombre_modelo = nombre
        self.dispositivo = dispositivo
        self.compute_type = compute
        log.info("Modelo listo en %.1f s.", time.perf_counter() - inicio)

    def transcribir(
        self,
        ruta_audio: str,
        idioma: str | None = None,
        *,
        usar_vocabulario: bool = True,
        usar_lexico: bool = True,
    ) -> Resultado:
        """`usar_vocabulario` y `usar_lexico` existen para medir su efecto (tools/evaluar_wer)."""
        if self._modelo is None:
            raise RuntimeError("El modelo todavía no está cargado.")
        idioma = (idioma or self.cfg.idioma).lower()
        lexico = self.lexico if usar_lexico else None
        with self._lock:
            inicio = time.perf_counter()
            segmentos, info = self._modelo.transcribe(
                ruta_audio,
                language=idioma,
                initial_prompt=(self.cfg.prompt_inicial or None) if usar_vocabulario else None,
                vad_filter=self.cfg.vad,
                beam_size=self.cfg.beam_size,
                temperature=0.0,
                condition_on_previous_text=False,
                word_timestamps=self.cfg.confianza_palabras,
            )
            partes: list[str] = []
            peso_total = 0.0
            confianza_acumulada = 0.0
            dudosas: dict[str, dict] = {}
            for seg in segmentos:
                texto = seg.text.strip()
                if not texto:
                    continue
                partes.append(texto)
                duracion = max(seg.end - seg.start, 0.01)
                peso_total += duracion
                confianza_acumulada += math.exp(seg.avg_logprob) * duracion
                for w in seg.words or []:
                    palabra = _NO_PALABRA.sub("", w.word)
                    if not palabra or w.probability >= self.cfg.umbral_confianza:
                        continue
                    if lexico:
                        palabra = lexico.aplicar(palabra)
                    previa = dudosas.get(clave(palabra))
                    if previa is None or w.probability < previa["probabilidad"]:
                        dudosas[clave(palabra)] = {"palabra": palabra, "probabilidad": round(w.probability, 3)}
            transcurrido = time.perf_counter() - inicio

        texto_crudo = " ".join(partes).strip()
        if _sin_acentos(texto_crudo).lower().strip(" .!¡") in {
            _sin_acentos(a).strip(" .!¡") for a in _ALUCINACIONES
        }:
            texto_crudo = ""
            dudosas = {}
        texto_final = lexico.aplicar(texto_crudo) if lexico else texto_crudo
        confianza = round(confianza_acumulada / peso_total, 3) if peso_total and texto_final else None
        return Resultado(
            texto=texto_final,
            duracion_audio=round(float(info.duration), 2),
            tiempo_proceso=round(transcurrido, 2),
            confianza=confianza,
            idioma=idioma,
            dudosas=sorted(dudosas.values(), key=lambda d: d["probabilidad"])[:_MAX_DUDOSAS],
            texto_sin_lexico=texto_crudo,
        )
