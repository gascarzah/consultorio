# whisper-service

Servicio de transcripción de voz **local** para el dictado del consultorio. Usa
[faster-whisper](https://github.com/SYSTRAN/faster-whisper) (Whisper) y solo lo llama el backend
Spring Boot: el audio no sale de la red de la clínica ni pasa por servidores de terceros.

```
Navegador (MediaRecorder) ──audio──▶ Backend  POST /consultorio/voz/transcribir  (JWT)
                                          └──▶ whisper-service  POST /transcribir  (127.0.0.1:8001)
                                                    └── texto ──▶ el campo de la consulta (editable)
```

## Instalación (Windows)

Requisitos: Python 3.10+ (probado con 3.12). Para usar GPU: driver NVIDIA reciente (CUDA 12).

```bat
cd whisper-service
instalar.bat
```

Crea `.venv`, instala las dependencias (y las librerías CUDA si detecta `nvidia-smi`) y copia
`.env.example` a `.env`. **La primera vez que arranca descarga el modelo** (large-v3 ≈ 3 GB, requiere
internet una sola vez; queda en la caché de Hugging Face o en `WHISPER_MODEL_DIR`).

## Uso

```bat
iniciar.bat
```

Debe quedar escuchando en `http://127.0.0.1:8001`. Comprobación: `http://127.0.0.1:8001/health`
→ `{"estado":"ok","modelo":"large-v3","dispositivo":"cuda",...}`.

`scripts\start-dev.bat` lo abre automáticamente junto al backend y el frontend si ya está instalado.

Luego, en el backend (`backend/.env`) las variables por defecto ya apuntan a este servicio
(`VOZ_URL=http://localhost:8001`). En el frontend, el dictado local es el motor por defecto.

## Configuración (`.env`)

| Variable | Defecto | Notas |
|---|---|---|
| `WHISPER_MODEL` | `large-v3` | `tiny`, `base`, `small`, `medium`, `large-v3`, `large-v3-turbo` |
| `WHISPER_DEVICE` | `auto` | `auto` usa la GPU NVIDIA si hay; si no, CPU |
| `WHISPER_COMPUTE_TYPE` | `auto` | `float16` en GPU moderna; si la GPU no lo soporta (p. ej. Pascal) elige `int8` |
| `WHISPER_CPU_FALLBACK_MODEL` | `small` | Si la GPU falla al cargar, se usa este modelo en CPU |
| `WHISPER_LANGUAGE` | `es` | Idioma por defecto |
| `WHISPER_API_KEY` | vacío | Si se define, el backend debe enviarla (`VOZ_API_KEY`) |
| `WHISPER_MAX_AUDIO_MB` | `15` | Alinear con `app.voz.max-audio-mb` del backend |
| `WHISPER_LEXICO` | `true` | Post-procesamiento léxico (ver abajo) |
| `WHISPER_CONFIANZA_PALABRAS` | `true` | Calcula la confianza por palabra para marcar las dudosas |
| `WHISPER_UMBRAL_CONFIANZA` | `0.5` | Palabras por debajo se marcan para revisión. Valor inicial, sin calibrar |

Recomendación de modelo: GPU con 8 GB o más → `large-v3`; GPU de 4 GB o solo CPU → `small` o `medium`.
El vocabulario odontológico que se le da a Whisper como contexto está en `vocabulario.txt`.

### Terminología odontológica (HU044)

- **Post-procesamiento léxico** (`app/lexico.py`): aplica `correcciones.txt` (`incorrecto => correcto`),
  convierte números de pieza ("pieza dieciocho", "pieza uno ocho" → "pieza 18") y corrige tildes de
  los términos de `vocabulario.txt`. `correcciones.txt` viene vacío: se llena con los errores que
  aparezcan en `evaluacion_sustituciones.csv` (ver la sección siguiente). Reinicie el servicio tras editarlo.
- **Baja confianza**: `/transcribir` devuelve `dudosas` (`[{palabra, probabilidad}]`); el front las
  muestra bajo el campo para que el profesional las revise.
- **Comandos del odontograma**: los interpreta el front (`components/Odontograma/comandosVoz.js`).
- Pruebas: `python -m unittest discover -s tests -t .`

## Medir precisión y tiempos (para la tesis)

1. Grabe 20–30 dictados reales y guárdelos en una carpeta (por ejemplo `evaluacion\`) como
   `caso01.wav` (o `.mp3`, `.m4a`, `.webm`) junto con su texto correcto en `caso01.txt`.
2. Ejecute:

```bat
.venv\Scripts\activate
python -m tools.evaluar_wer evaluacion
```

Imprime por archivo la duración del audio, el tiempo de proceso, el RTF (proceso ÷ audio) y el **WER**
(tasa de error de palabras), y guarda `evaluacion\evaluacion_resultados.csv`. Para comparar modelos
cambie `WHISPER_MODEL` y repita; para comparar con Chrome, mida el mismo texto de referencia con
`VITE_VOICE_ENGINE=chrome`.

Para medir el efecto del vocabulario y del léxico (HU044):

```bat
python -m tools.evaluar_wer evaluacion --comparar
```

Reporta tres WER por audio (sin vocabulario, con vocabulario, con vocabulario + léxico) y guarda
`evaluacion_comparacion.csv` y `evaluacion_sustituciones.csv` (palabra esperada, palabra transcrita,
veces). Las sustituciones que se repiten son las candidatas para `correcciones.txt`; después de
agregarlas, vuelva a medir con **otros** audios para no medir sobre los mismos datos con que se ajustó.

## Privacidad

- El audio se recibe, se transcribe y se borra del disco al terminar; no se guarda.
- El servicio y el backend **no escriben el texto transcrito en los logs** (solo tamaños y tiempos).
- Escucha solo en `127.0.0.1` por defecto. Si lo expone a otra máquina, defina `WHISPER_API_KEY` y
  `VOZ_API_KEY`, y póngalo detrás de la red interna de la clínica.

## Problemas frecuentes

- **"El servicio de voz no está disponible"** en la pantalla: `iniciar.bat` no está corriendo o aún
  está cargando el modelo (la primera vez tarda). Revise `http://127.0.0.1:8001/health`.
- **Arranca en CPU pese a tener GPU**: mire el log; si dice que no pudo usar la GPU, instale
  `requirements-gpu.txt` o actualice el driver NVIDIA.
- **El navegador no pide micrófono**: el dictado requiere `localhost` o HTTPS.
- **Producción con Docker**: ver la sección siguiente.

## Docker

`docker-compose.yml` y `docker-compose.prod.yml` incluyen un servicio `whisper` **opcional** (perfil
`voz`), construido con el `Dockerfile` de esta carpeta (imagen CPU, `python:3.12-slim`). No publica
puertos (`expose`, sin `ports`): solo el backend lo alcanza por la red interna en
`http://whisper:8001`, que es el valor por defecto de `VOZ_URL` en ambos compose.

```bash
# Desarrollo
docker compose --profile voz up -d --build
# Producción
docker compose -f docker-compose.prod.yml --env-file .env.prod --profile voz up -d --build
```

- Sin `--profile voz` el contenedor no se crea y el dictado responde 503; el resto funciona.
- Modelo: `WHISPER_MODEL` (por defecto `small` en el compose, porque corre en CPU). Se descarga la
  primera vez (requiere internet) y queda en el volumen `whisper_models` / `whisper_models_prod`
  (`/models` dentro del contenedor). El healthcheck espera a que `/health` devuelva `"estado":"ok"`.
- Clave: `VOZ_API_KEY` en el `.env` de la raíz / `.env.prod` se pasa al backend y al contenedor
  (`WHISPER_API_KEY`).
- Dentro del contenedor escucha en `0.0.0.0` porque está aislado en la red de Docker. **No** agregue
  `ports:` a este servicio: el audio clínico no debe salir de la red interna.
- La imagen no usa GPU. Para usar la GPU, corra el servicio en el host (`iniciar.bat`) y apunte el
  backend con `VOZ_URL=http://host.docker.internal:8001` (en Linux, agregue al backend
  `extra_hosts: ["host.docker.internal:host-gateway"]` y haga que el servicio escuche solo en la IP
  del puente Docker, protegido por firewall y con `WHISPER_API_KEY`).
