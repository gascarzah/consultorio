const MIMES_PREFERIDOS = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4",
];

/** Primer formato de grabación que soporte el navegador ("" = dejar que elija). */
export function elegirMimeType(MediaRecorderCtor = globalThis.MediaRecorder) {
  if (!MediaRecorderCtor || typeof MediaRecorderCtor.isTypeSupported !== "function") return "";
  return MIMES_PREFERIDOS.find((m) => MediaRecorderCtor.isTypeSupported(m)) || "";
}

/** Extensión de archivo para el tipo MIME (el servicio decodifica con ffmpeg/PyAV según el contenido). */
export function extensionPorMime(mime = "") {
  const tipo = String(mime).toLowerCase();
  if (tipo.includes("ogg")) return "ogg";
  if (tipo.includes("mp4") || tipo.includes("aac")) return "m4a";
  return "webm";
}

/** "es-PE" → "es". */
export function idiomaCorto(lang = "es") {
  return String(lang || "es").split("-")[0].toLowerCase() || "es";
}

/** Minúsculas y sin tildes, para comparar palabras dictadas. */
export function sinTildes(texto = "") {
  return String(texto).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/**
 * Posición [inicio, fin) de la última aparición de `palabra` como palabra completa en `texto`,
 * sin distinguir tildes ni mayúsculas; null si ya no está (p. ej. el usuario la corrigió).
 * Se busca la última porque el dictado se suma al final del texto existente.
 */
export function ubicarPalabra(texto = "", palabra = "") {
  // Las posiciones valen para `texto` solo si quitar tildes no cambia la longitud (texto en NFC).
  const t = sinTildes(texto);
  const p = sinTildes(palabra).trim();
  if (!p || t.length !== String(texto).length) return null;
  const esLetra = (c) => Boolean(c) && /[\p{L}\p{N}]/u.test(c);
  let desde = t.length;
  while (desde >= 0) {
    const i = t.lastIndexOf(p, desde);
    if (i < 0) return null;
    if (!esLetra(t[i - 1]) && !esLetra(t[i + p.length])) return [i, i + p.length];
    desde = i - 1;
  }
  return null;
}

/** Dudosas que siguen presentes en el texto (las corregidas desaparecen solas). */
export function dudosasVigentes(texto = "", dudosas = []) {
  return (dudosas || []).filter((d) => d?.palabra && ubicarPalabra(texto, d.palabra));
}

/** True si el navegador puede grabar audio (requiere HTTPS o localhost). */
export function puedeGrabarAudio() {
  return (
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof globalThis.MediaRecorder !== "undefined"
  );
}
