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
  return (
    String(lang || "es")
      .split("-")[0]
      .toLowerCase() || "es"
  );
}

/** Minúsculas y sin tildes, para comparar palabras dictadas. */
export function sinTildes(texto = "") {
  return String(texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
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

/** Límite de celdas de la matriz de Levenshtein (~5 min de dictado contra un texto similar). */
const MAX_CELDAS_DISTANCIA = 25_000_000;

/**
 * Distancia de Levenshtein por caracteres (inserciones, borrados y sustituciones de 1).
 * Distingue mayúsculas, tildes y puntuación: corregirlas también es editar el dictado.
 * Devuelve null si los textos son demasiado largos para calcularla sin trabar la página.
 */
export function distanciaEdicion(a = "", b = "", maxCeldas = MAX_CELDAS_DISTANCIA) {
  let x = String(a ?? "");
  let y = String(b ?? "");
  let inicio = 0;
  while (inicio < x.length && inicio < y.length && x[inicio] === y[inicio]) inicio += 1;
  let finX = x.length;
  let finY = y.length;
  while (finX > inicio && finY > inicio && x[finX - 1] === y[finY - 1]) {
    finX -= 1;
    finY -= 1;
  }
  x = x.slice(inicio, finX);
  y = y.slice(inicio, finY);
  if (!x.length) return y.length;
  if (!y.length) return x.length;
  if (x.length * y.length > maxCeldas) return null;

  let previa = Array.from({ length: y.length + 1 }, (_, j) => j);
  let actual = new Array(y.length + 1);
  for (let i = 1; i <= x.length; i += 1) {
    actual[0] = i;
    for (let j = 1; j <= y.length; j += 1) {
      const costo = x[i - 1] === y[j - 1] ? 0 : 1;
      actual[j] = Math.min(previa[j] + 1, actual[j - 1] + 1, previa[j - 1] + costo);
    }
    [previa, actual] = [actual, previa];
  }
  return previa[y.length];
}

/**
 * Cuánto corrigió el usuario un dictado. El dictado se suma al final de `base`, así que el fragmento
 * que le corresponde es lo que queda en `textoFinal` después de `base`.
 * Devuelve null (no se mide) si:
 * - el texto anterior al dictado cambió: no se puede separar qué parte es del dictado;
 * - el fragmento quedó vacío: el dictado se descartó, no se corrigió;
 * - los textos son demasiado largos para la distancia.
 */
export function medirCorreccion({ base = "", dictado = "", textoFinal = "" } = {}) {
  const inicial = String(dictado ?? "").trim();
  const previo = String(base ?? "").trim();
  const final = String(textoFinal ?? "");
  if (!inicial || !final.startsWith(previo)) return null;
  const fragmento = final.slice(previo.length).trim();
  if (!fragmento) return null;
  const distancia = distanciaEdicion(inicial, fragmento);
  if (distancia == null) return null;
  return { caracteresCorregidos: distancia, caracteresFinales: fragmento.length };
}

/** True si el navegador puede grabar audio (requiere HTTPS o localhost). */
export function puedeGrabarAudio() {
  return (
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof globalThis.MediaRecorder !== "undefined"
  );
}
