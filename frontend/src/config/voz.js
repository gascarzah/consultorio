/**
 * Configuración del dictado por voz.
 *
 * VITE_VOICE_ENGINE:
 *   "whisper" (por defecto) → el audio va al backend y se transcribe con whisper-service (local).
 *   "chrome"                → Web Speech API del navegador (el audio va a servidores de Google).
 *                             Solo para desarrollo o para comparar precisión; no es un respaldo automático.
 */
const motor = String(import.meta.env.VITE_VOICE_ENGINE || "whisper").toLowerCase();

export const VOICE_ENGINE = motor === "chrome" ? "chrome" : "whisper";

const numero = (valor, defecto) => {
  const n = Number(valor);
  return Number.isFinite(n) && n >= 0 ? n : defecto;
};

/** Cada cuántos ms se envía el audio acumulado para mostrar texto parcial (0 = solo al detener). */
export const VOICE_PARTIAL_MS = numero(import.meta.env.VITE_VOICE_PARTIAL_MS, 4000);

/** Pasado este tiempo de grabación ya no se piden parciales (el costo crece con la duración). */
export const VOICE_PARTIAL_MAX_SECONDS = numero(import.meta.env.VITE_VOICE_PARTIAL_MAX_SECONDS, 90);

/** Duración máxima de un dictado; al llegar se detiene y transcribe solo. */
export const VOICE_MAX_SECONDS = numero(import.meta.env.VITE_VOICE_MAX_SECONDS, 300) || 300;

/** Bits por segundo del audio grabado (voz clara con poco peso: ~6 KB/s). */
export const VOICE_AUDIO_BPS = 48000;
