# Imagen CPU del servicio de dictado local. Solo debe ser alcanzable por el backend
# en la red interna de Docker: no publicar el puerto 8001 al host ni a internet.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1 \
    WHISPER_HOST=0.0.0.0 \
    WHISPER_PORT=8001 \
    WHISPER_DEVICE=cpu \
    WHISPER_MODEL_DIR=/models \
    HF_HOME=/models/hf

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY app/ ./app/
COPY vocabulario.txt correcciones.txt ./

RUN useradd --create-home --uid 1000 whisper \
    && mkdir -p /models \
    && chown -R whisper:whisper /models
USER whisper

VOLUME ["/models"]
EXPOSE 8001

HEALTHCHECK --interval=30s --timeout=5s --start-period=300s --retries=3 \
    CMD python -c "import json,urllib.request,sys; r=json.load(urllib.request.urlopen('http://127.0.0.1:8001/health', timeout=4)); sys.exit(0 if r.get('estado')=='ok' else 1)"

CMD ["python", "-m", "app.main"]
