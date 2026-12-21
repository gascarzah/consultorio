import clienteAxios from "../config/axios";

/** Transcripción de un audio con whisper-service a través del backend. */
export async function transcribirAudio(blob, { idioma = "es", nombre = "dictado.webm" } = {}) {
  const form = new FormData();
  form.append("audio", blob, nombre);
  if (idioma) form.append("idioma", idioma);
  const { data } = await clienteAxios.post("/voz/transcribir", form, { timeout: 120000 });
  return data;
}

/**
 * Registra las marcas de tiempo de un dictado (HU043): inicio, fin y tiempos del motor.
 * No envía audio ni texto. Quien llama debe tratarlo como "mejor esfuerzo" (no bloquear la UI).
 */
export async function registrarDictado(datos) {
  const { data } = await clienteAxios.post("/voz/dictados", datos, { timeout: 8000 });
  return data;
}

/**
 * Corrección manual de un dictado (HU045): solo números ({ caracteresCorregidos, caracteresFinales }),
 * nunca el texto. Mejor esfuerzo, igual que registrarDictado.
 */
export async function registrarCorreccionDictado(idDictadoVoz, medicion) {
  await clienteAxios.patch(`/voz/dictados/${idDictadoVoz}/correccion`, medicion, { timeout: 8000 });
}

/** Métricas de uso del dictado (HU045). Fechas "YYYY-MM-DD"; sin fechas = últimos 30 días. */
export async function obtenerMetricasVoz({ desde, hasta } = {}) {
  const { data } = await clienteAxios.get("/voz/metricas", { params: { desde, hasta } });
  return data;
}

/** Descarga el reporte de métricas en CSV (va con JWT, por eso no es un enlace directo). */
export async function descargarMetricasVoz({ desde, hasta } = {}) {
  const { data } = await clienteAxios.get("/voz/metricas/exportar", {
    params: { desde, hasta },
    responseType: "blob",
  });
  const url = URL.createObjectURL(data);
  const enlace = document.createElement("a");
  enlace.href = url;
  enlace.download = `metricas-dictado-voz_${desde || "inicio"}_${hasta || "hoy"}.csv`;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  URL.revokeObjectURL(url);
}

let estadoCache = { at: 0, promesa: null };

/**
 * Estado del servicio de voz ({ habilitado, disponible, modelo, dispositivo }).
 * Se cachea unos segundos para no consultarlo en cada campo de texto.
 */
export function obtenerEstadoVoz({ maxEdadMs = 15000 } = {}) {
  const ahora = Date.now();
  if (estadoCache.promesa && ahora - estadoCache.at < maxEdadMs) {
    return estadoCache.promesa;
  }
  const promesa = clienteAxios
    .get("/voz/estado", { timeout: 5000 })
    .then(({ data }) => data)
    .catch(() => ({ habilitado: true, disponible: false }))
    .then((estado) => {
      // Solo se recuerda cuando está disponible: si estaba caído, el próximo intento vuelve a consultar.
      if (!estado?.disponible) estadoCache = { at: 0, promesa: null };
      return estado;
    });
  estadoCache = { at: ahora, promesa };
  return promesa;
}

/** Mensaje legible para un error de axios del dictado. */
export function mensajeErrorVoz(error, porDefecto) {
  const status = error?.response?.status;
  const mensaje = error?.response?.data?.message;
  if (status === 503) {
    return mensaje || "El servicio de voz no está disponible. Escriba el texto manualmente.";
  }
  if (status === 403) return "No tiene permisos para usar el dictado por voz.";
  if (status === 413) return "El dictado es demasiado largo. Divídalo en partes más cortas.";
  if (status === 400) return mensaje || "El audio no se pudo procesar.";
  return mensaje || porDefecto;
}
