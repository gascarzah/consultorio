"""Evalúa la precisión (WER) y el tiempo de transcripción con una carpeta de dictados de prueba.

Uso (desde whisper-service, con el entorno activado):
    python -m tools.evaluar_wer evaluacion\\
    python -m tools.evaluar_wer evaluacion\\ --comparar

La carpeta debe tener pares  nombre.(wav|mp3|m4a|webm|ogg|flac)  +  nombre.txt  (texto de referencia).
Imprime una tabla y guarda evaluacion_resultados.csv dentro de la carpeta.

Con --comparar (HU044) cada audio se transcribe dos veces y se reportan tres WER:
  sin vocabulario | con vocabulario | con vocabulario + post-procesamiento léxico
y se guarda evaluacion_sustituciones.csv: qué palabra se esperaba y cuál escribió Whisper, con
cuántas veces ocurrió. Las que se repitan son candidatas para correcciones.txt.
"""

from __future__ import annotations

import argparse
import csv
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

from app.config import cargar_config
from app.motor import Motor

AUDIOS = {".wav", ".mp3", ".m4a", ".webm", ".ogg", ".flac"}


def normalizar(texto: str) -> list[str]:
    texto = unicodedata.normalize("NFD", texto.lower())
    texto = "".join(c for c in texto if unicodedata.category(c) != "Mn")
    texto = re.sub(r"[^a-z0-9ñ\s]", " ", texto)
    return texto.split()


def alinear(referencia: list[str], hipotesis: list[str]) -> tuple[int, list[tuple[str, str]]]:
    """Distancia de edición por palabras y lista de sustituciones (esperada, transcrita)."""
    n, m = len(referencia), len(hipotesis)
    d = [[0] * (m + 1) for _ in range(n + 1)]
    for i in range(n + 1):
        d[i][0] = i
    for j in range(m + 1):
        d[0][j] = j
    for i in range(1, n + 1):
        for j in range(1, m + 1):
            costo = 0 if referencia[i - 1] == hipotesis[j - 1] else 1
            d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + costo)
    sustituciones = []
    i, j = n, m
    while i > 0 and j > 0:
        costo = 0 if referencia[i - 1] == hipotesis[j - 1] else 1
        if d[i][j] == d[i - 1][j - 1] + costo:
            if costo:
                sustituciones.append((referencia[i - 1], hipotesis[j - 1]))
            i, j = i - 1, j - 1
        elif d[i][j] == d[i - 1][j] + 1:
            i -= 1
        else:
            j -= 1
    sustituciones.reverse()
    return d[n][m], sustituciones


def wer(referencia: list[str], hipotesis: list[str]) -> float:
    """Tasa de error de palabras: (sustituciones + borrados + inserciones) / palabras de la referencia."""
    if not referencia:
        return 0.0 if not hipotesis else 1.0
    return alinear(referencia, hipotesis)[0] / len(referencia)


def _pares(carpeta: Path) -> list[tuple[Path, Path]]:
    return sorted(
        (a, a.with_suffix(".txt"))
        for a in carpeta.iterdir()
        if a.suffix.lower() in AUDIOS and a.with_suffix(".txt").exists()
    )


def evaluar(motor: Motor, pares, carpeta: Path) -> None:
    print(f"{'archivo':32} {'audio s':>8} {'proceso s':>10} {'RTF':>6} {'WER %':>7}")
    filas = []
    for audio, ref in pares:
        r = motor.transcribir(str(audio))
        referencia = normalizar(ref.read_text(encoding="utf-8"))
        error = wer(referencia, normalizar(r.texto)) * 100
        rtf = r.tiempo_proceso / r.duracion_audio if r.duracion_audio else 0.0
        filas.append((audio.name, r.duracion_audio, r.tiempo_proceso, rtf, error))
        print(f"{audio.name[:32]:32} {r.duracion_audio:8.1f} {r.tiempo_proceso:10.2f} {rtf:6.2f} {error:7.1f}")

    total_audio = sum(f[1] for f in filas)
    total_proc = sum(f[2] for f in filas)
    wer_medio = sum(f[4] for f in filas) / len(filas)
    print(f"\nPromedio WER: {wer_medio:.1f} %   RTF global: {total_proc / total_audio:.2f}")

    destino = carpeta / "evaluacion_resultados.csv"
    with destino.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["archivo", "duracion_audio_s", "tiempo_proceso_s", "rtf", "wer_pct"])
        w.writerows(filas)
    print(f"Resultados guardados en {destino}")


def comparar(motor: Motor, pares, carpeta: Path) -> None:
    print(f"{'archivo':32} {'sin vocab %':>12} {'con vocab %':>12} {'+ lexico %':>11}")
    filas = []
    sustituciones: Counter[tuple[str, str]] = Counter()
    for audio, ref in pares:
        referencia = normalizar(ref.read_text(encoding="utf-8"))
        base = motor.transcribir(str(audio), usar_vocabulario=False, usar_lexico=False)
        con = motor.transcribir(str(audio))
        w_base = wer(referencia, normalizar(base.texto)) * 100
        w_vocab = wer(referencia, normalizar(con.texto_sin_lexico)) * 100
        w_lexico = wer(referencia, normalizar(con.texto)) * 100
        sustituciones.update(alinear(referencia, normalizar(con.texto))[1])
        filas.append((audio.name, w_base, w_vocab, w_lexico))
        print(f"{audio.name[:32]:32} {w_base:12.1f} {w_vocab:12.1f} {w_lexico:11.1f}")

    n = len(filas)
    medias = [sum(f[i] for f in filas) / n for i in (1, 2, 3)]
    print(
        f"\nPromedio WER ({n} audios): sin vocabulario {medias[0]:.1f} %  |  "
        f"con vocabulario {medias[1]:.1f} %  |  + léxico {medias[2]:.1f} %"
    )

    destino = carpeta / "evaluacion_comparacion.csv"
    with destino.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["archivo", "wer_sin_vocabulario_pct", "wer_con_vocabulario_pct", "wer_con_lexico_pct"])
        w.writerows(filas)
    destino_s = carpeta / "evaluacion_sustituciones.csv"
    with destino_s.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["esperada", "transcrita", "veces"])
        w.writerows((esp, tra, veces) for (esp, tra), veces in sustituciones.most_common())
    print(f"Resultados guardados en {destino} y {destino_s}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("carpeta", type=Path)
    parser.add_argument(
        "--comparar",
        action="store_true",
        help="mide el efecto del vocabulario y del post-procesamiento léxico (HU044)",
    )
    args = parser.parse_args()

    pares = _pares(args.carpeta)
    if not pares:
        print("No hay pares audio + .txt en la carpeta.")
        return 1

    motor = Motor(cargar_config())
    motor.cargar()
    print(f"Modelo: {motor.nombre_modelo} ({motor.dispositivo}, {motor.compute_type})\n")
    if args.comparar:
        comparar(motor, pares, args.carpeta)
    else:
        evaluar(motor, pares, args.carpeta)
    return 0


if __name__ == "__main__":
    sys.exit(main())
