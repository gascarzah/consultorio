"""Post-procesamiento léxico del texto transcrito (HU044).

Tres pasos, en este orden:
1. Correcciones de `correcciones.txt` ("incorrecto => correcto"): homófonos y errores frecuentes
   observados en dictados reales. El archivo se llena a partir de la medición con evaluar_wer.
2. Números de pieza dental: "dieciocho" -> 18 y, tras "pieza"/"diente", "uno ocho" o "1 8" -> 18.
3. Ortografía del vocabulario: una palabra que coincide con un término de `vocabulario.txt`
   salvo tildes o mayúsculas se escribe como en el vocabulario ("radiografia" -> "radiografía").
"""

from __future__ import annotations

import re
import unicodedata
from pathlib import Path

PIEZAS_FDI = frozenset(
    [c * 10 + u for c in (1, 2, 3, 4) for u in range(1, 9)]
    + [c * 10 + u for c in (5, 6, 7, 8) for u in range(1, 6)]
)

_UNIDADES = {
    "uno": 1, "dos": 2, "tres": 3, "cuatro": 4, "cinco": 5,
    "seis": 6, "siete": 7, "ocho": 8, "nueve": 9,
}
_DECENAS = {"treinta": 30, "cuarenta": 40, "cincuenta": 50, "sesenta": 60, "setenta": 70, "ochenta": 80}
_ESPECIALES = {
    "once": 11, "doce": 12, "trece": 13, "catorce": 14, "quince": 15,
    "dieciseis": 16, "diecisiete": 17, "dieciocho": 18, "diecinueve": 19,
    "veintiuno": 21, "veintidos": 22, "veintitres": 23, "veinticuatro": 24,
    "veinticinco": 25, "veintiseis": 26, "veintisiete": 27, "veintiocho": 28, "veintinueve": 29,
}


def sin_acentos(texto: str) -> str:
    normal = unicodedata.normalize("NFD", texto)
    return "".join(c for c in normal if unicodedata.category(c) != "Mn")


def clave(palabra: str) -> str:
    return sin_acentos(palabra).lower()


def _numeros_en_palabras() -> dict[str, int]:
    numeros = dict(_ESPECIALES)
    for decena, valor in _DECENAS.items():
        for unidad, u in _UNIDADES.items():
            numeros[f"{decena} y {unidad}"] = valor + u
    return numeros


_NUMEROS = _numeros_en_palabras()
_CON_TILDE = ["dieciséis", "veintidós", "veintitrés", "veintiséis"]
# Más largos primero para que "treinta y uno" gane a "treinta".
_RE_NUMERO = re.compile(
    r"\b("
    + "|".join(sorted((re.escape(n) for n in [*_NUMEROS, *_CON_TILDE]), key=len, reverse=True))
    + r")\b",
    re.IGNORECASE,
)
_DIGITO = r"(?:[1-8]|uno|dos|tres|cuatro|cinco|seis|siete|ocho)"
_RE_PAR_DIGITOS = re.compile(
    rf"\b(piezas?|dientes?)(\s+)({_DIGITO})\s*[\s.\-]\s*({_DIGITO})\b",
    re.IGNORECASE,
)
_RE_PALABRA = re.compile(r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]+")


def _digito(token: str) -> int:
    return int(token) if token.isdigit() else _UNIDADES[token.lower()]


def _con_mayuscula_de(original: str, nueva: str) -> str:
    return nueva[:1].upper() + nueva[1:] if original[:1].isupper() else nueva


def leer_correcciones(ruta: Path) -> list[tuple[str, str]]:
    """Líneas "incorrecto => correcto"; ignora vacías y comentarios (#)."""
    if not ruta.exists():
        return []
    pares = []
    for linea in ruta.read_text(encoding="utf-8").splitlines():
        linea = linea.strip()
        if not linea or linea.startswith("#") or "=>" not in linea:
            continue
        incorrecto, correcto = (p.strip() for p in linea.split("=>", 1))
        if incorrecto and correcto:
            pares.append((incorrecto, correcto))
    return pares


def leer_terminos(ruta: Path) -> list[str]:
    """Palabras de 4 letras o más del vocabulario (se usan para corregir tildes)."""
    if not ruta.exists():
        return []
    return [p for p in _RE_PALABRA.findall(ruta.read_text(encoding="utf-8")) if len(p) >= 4]


class Lexico:
    def __init__(self, terminos: list[str], correcciones: list[tuple[str, str]]) -> None:
        self._ortografia = {clave(t): t.lower() for t in terminos}
        # Frases más largas primero: "pulpa itis" antes que "pulpa".
        self._correcciones = [
            (re.compile(r"(?<!\w)" + re.escape(mal) + r"(?!\w)", re.IGNORECASE), bien)
            for mal, bien in sorted(correcciones, key=lambda p: len(p[0]), reverse=True)
        ]

    @classmethod
    def desde_archivos(cls, vocabulario: Path, correcciones: Path) -> "Lexico":
        return cls(leer_terminos(vocabulario), leer_correcciones(correcciones))

    def aplicar(self, texto: str) -> str:
        if not texto:
            return texto
        for patron, bien in self._correcciones:
            texto = patron.sub(lambda m, b=bien: _con_mayuscula_de(m.group(0), b), texto)
        texto = self._numeros(texto)
        return _RE_PALABRA.sub(lambda m: self.palabra(m.group(0)), texto)

    def palabra(self, palabra: str) -> str:
        canonica = self._ortografia.get(clave(palabra))
        if not canonica or canonica == palabra.lower():
            return palabra
        return _con_mayuscula_de(palabra, canonica)

    @staticmethod
    def _numeros(texto: str) -> str:
        texto = _RE_NUMERO.sub(lambda m: str(_NUMEROS[clave(m.group(1))]), texto)

        def par(m: re.Match) -> str:
            numero = _digito(m.group(3)) * 10 + _digito(m.group(4))
            if numero not in PIEZAS_FDI:
                return m.group(0)
            return f"{m.group(1)}{m.group(2)}{numero}"

        return _RE_PAR_DIGITOS.sub(par, texto)
