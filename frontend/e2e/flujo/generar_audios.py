"""Genera los audios en español del guion (narración y dictados) con edge-tts.

Uso: python generar_audios.py   (requiere `pip install edge-tts` y ffmpeg en el PATH o en FFMPEG)
Solo se envían a Microsoft las frases ficticias de guion.json, nunca audio ni datos de pacientes.
"""

import asyncio
import json
import os
import subprocess
import wave
from pathlib import Path

import edge_tts

BASE = Path(__file__).parent
SALIDA = BASE / "audios"
FFMPEG = os.environ.get("FFMPEG", "ffmpeg")


async def main() -> None:
    guion = json.loads((BASE / "guion.json").read_text(encoding="utf-8"))
    SALIDA.mkdir(exist_ok=True)
    ruta_previo = SALIDA / "manifiesto.json"
    ruta_textos = SALIDA / "textos.json"
    previo = json.loads(ruta_previo.read_text(encoding="utf-8")) if ruta_previo.exists() else {}
    textos_previos = (
        json.loads(ruta_textos.read_text(encoding="utf-8")) if ruta_textos.exists() else {}
    )
    manifiesto, textos = {}, {}
    for clave, clip in guion["clips"].items():
        voz = guion["voces"][clip["voz"]]
        mp3 = SALIDA / f"{clave}.mp3"
        wav = SALIDA / f"{clave}.wav"
        textos[clave] = f"{voz}|{clip['texto']}"
        if wav.exists() and clave in previo and textos_previos.get(clave) == textos[clave]:
            manifiesto[clave] = previo[clave]
            continue
        await edge_tts.Communicate(clip["texto"], voz, rate="-5%").save(str(mp3))
        subprocess.run(
            [FFMPEG, "-y", "-loglevel", "error", "-i", str(mp3), "-ac", "1", "-ar", "48000", str(wav)],
            check=True,
        )
        mp3.unlink()
        with wave.open(str(wav)) as w:
            manifiesto[clave] = round(w.getnframes() / w.getframerate(), 3)
        print(f"{clave}: {manifiesto[clave]} s")
    ruta_previo.write_text(json.dumps(manifiesto, indent=2), encoding="utf-8")
    ruta_textos.write_text(json.dumps(textos, indent=2, ensure_ascii=False), encoding="utf-8")


asyncio.run(main())
