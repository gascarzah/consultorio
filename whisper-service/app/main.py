"""API HTTP del servicio de voz. El backend (Spring Boot) es su único cliente."""

from __future__ import annotations

import hmac
import logging
import os
import re
import tempfile
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile

from .config import cargar_config
from .motor import Motor

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
log = logging.getLogger("whisper-service")

cfg = cargar_config()
motor = Motor(cfg)

_IDIOMA = re.compile(r"^[a-z]{2,3}$")


@asynccontextmanager
async def lifespan(_: FastAPI):
    motor.cargar()
    yield


app = FastAPI(title="whisper-service", version="1.0.0", lifespan=lifespan)


def verificar_clave(x_api_key: str | None = Header(default=None)) -> None:
    if cfg.api_key and not hmac.compare_digest(x_api_key or "", cfg.api_key):
        raise HTTPException(status_code=401, detail="Clave de API inválida.")


@app.get("/health")
def health() -> dict:
    return {
        "estado": "ok" if motor.listo else "cargando",
        "modelo": motor.nombre_modelo,
        "dispositivo": motor.dispositivo,
        "computeType": motor.compute_type,
        "respaldoCpu": motor.respaldo_activo,
    }


@app.post("/transcribir", dependencies=[Depends(verificar_clave)])
def transcribir(audio: UploadFile = File(...), idioma: str | None = Form(default=None)) -> dict:
    if idioma and not _IDIOMA.match(idioma.lower()):
        raise HTTPException(status_code=400, detail="Idioma inválido.")

    limite = cfg.max_audio_mb * 1024 * 1024
    datos = audio.file.read(limite + 1)
    if not datos:
        raise HTTPException(status_code=400, detail="El audio está vacío.")
    if len(datos) > limite:
        raise HTTPException(status_code=413, detail=f"El audio supera {cfg.max_audio_mb} MB.")

    sufijo = os.path.splitext(audio.filename or "")[1] or ".webm"
    ruta = ""
    try:
        with tempfile.NamedTemporaryFile(suffix=sufijo, delete=False) as archivo:
            archivo.write(datos)
            ruta = archivo.name
        r = motor.transcribir(ruta, idioma)
    except HTTPException:
        raise
    except Exception as exc:  # noqa: BLE001
        # No se registra el contenido del audio ni el texto: son datos clínicos.
        log.exception("Error al transcribir")
        raise HTTPException(status_code=422, detail=f"No se pudo procesar el audio: {type(exc).__name__}") from exc
    finally:
        if ruta and os.path.exists(ruta):
            os.remove(ruta)

    log.info(
        "Transcrito: audio=%.1fs proceso=%.2fs caracteres=%d",
        r.duracion_audio,
        r.tiempo_proceso,
        len(r.texto),
    )
    return {
        "texto": r.texto,
        "duracion_audio": r.duracion_audio,
        "tiempo_proceso": r.tiempo_proceso,
        "confianza": r.confianza,
        "dudosas": r.dudosas,
        "idioma": r.idioma,
        "modelo": motor.nombre_modelo,
        "dispositivo": motor.dispositivo,
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host=cfg.host, port=cfg.port, log_level="info")
