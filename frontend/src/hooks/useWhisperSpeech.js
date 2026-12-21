import { useCallback, useEffect, useRef, useState } from "react";
import {
  VOICE_AUDIO_BPS,
  VOICE_MAX_SECONDS,
  VOICE_PARTIAL_MAX_SECONDS,
  VOICE_PARTIAL_MS,
} from "../config/voz";
import { VALIDATION_MESSAGES } from "../utils/ValidationMessages";
import { elegirMimeType, extensionPorMime, idiomaCorto, puedeGrabarAudio } from "../utils/voz";
import { mensajeErrorVoz, obtenerEstadoVoz, transcribirAudio } from "../utils/vozApi";

/** Solo una grabación activa en toda la app: al iniciar otra, la anterior se detiene y transcribe. */
let detenerActivo = null;

function liberar(sesion) {
  clearInterval(sesion.partialTimer);
  clearTimeout(sesion.maxTimer);
  sesion.stream?.getTracks().forEach((pista) => pista.stop());
}

const nuevoError = (message) => ({ message, at: Date.now() });

/**
 * Dictado con transcripción local (whisper-service vía backend).
 * Misma interfaz que useChromeSpeech, más `processing` (transcribiendo), `starting` y `error`.
 *
 * El audio se graba con MediaRecorder; cada VOICE_PARTIAL_MS se re-transcribe lo acumulado para
 * mostrar texto mientras se habla, y al detener se envía el audio completo (resultado final).
 */
export function useWhisperSpeech(language = "es-PE") {
  const [transcript, setTranscript] = useState("");
  const [listening, setListening] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState(null);
  const [ultimoDictado, setUltimoDictado] = useState(null);
  const [dudosas, setDudosas] = useState([]);

  const languageRef = useRef(language);
  languageRef.current = language;
  const sesionRef = useRef(null);
  const epochRef = useRef(0); // se incrementa al limpiar: los resultados viejos se descartan
  const intentoRef = useRef(0); // se incrementa al detener: cancela un inicio que aún espera el micrófono
  const montadoRef = useRef(true);

  const transcribirSesion = useCallback(async (sesion, esFinal) => {
    if (!sesion.chunks.length) return;
    if (!esFinal && (sesion.inflight || sesion.finalizando)) return;
    const blob = new Blob(sesion.chunks, { type: sesion.mime || "audio/webm" });
    if (esFinal && blob.size < 1500) return; // no se alcanzó a grabar nada
    sesion.inflight = true;
    try {
      const data = await transcribirAudio(blob, {
        idioma: idiomaCorto(languageRef.current),
        nombre: `dictado.${extensionPorMime(sesion.mime)}`,
      });
      if (!montadoRef.current || sesion.epoch !== epochRef.current) return;
      if (!esFinal && sesion.finalizando) return; // el resultado final ya viene en camino
      const texto = String(data?.texto || "").trim();
      // Punta a punta (HU045): de "Detener" a tener el texto final (subida + backend + Whisper + respuesta).
      const tiempoTotalSeg =
        esFinal && sesion.fin ? Math.max(0, Date.now() - sesion.fin) / 1000 : null;
      setTranscript(texto);
      if (esFinal) setDudosas(texto && Array.isArray(data?.dudosas) ? data.dudosas : []);
      if (esFinal && texto) {
        // Marcas de tiempo del dictado (HU043): el componente las envía al backend.
        setUltimoDictado({
          motor: "whisper",
          modelo: data?.modelo ?? null,
          inicio: new Date(sesion.inicio).toISOString(),
          fin: new Date(sesion.fin ?? Date.now()).toISOString(),
          duracionAudioSeg: data?.duracionAudio ?? null,
          tiempoProcesoSeg: data?.tiempoProceso ?? null,
          tiempoTotalSeg,
          caracteres: texto.length,
          confianza: data?.confianza ?? null,
        });
      }
    } catch (e) {
      if (esFinal) {
        if (montadoRef.current && sesion.epoch === epochRef.current) {
          setError(
            nuevoError(mensajeErrorVoz(e, VALIDATION_MESSAGES.ERROR.ERROR_TRANSCRIBIR_DICTADO)),
          );
        }
      } else {
        console.warn("Dictado parcial no disponible:", e?.message);
      }
    } finally {
      sesion.inflight = false;
    }
  }, []);

  const finalizar = useCallback(
    async (sesion) => {
      liberar(sesion);
      if (sesionRef.current === sesion) sesionRef.current = null;
      if (detenerActivo === sesion.detener) detenerActivo = null;
      try {
        await transcribirSesion(sesion, true);
      } finally {
        if (montadoRef.current) setProcessing(false);
      }
    },
    [transcribirSesion],
  );

  const detener = useCallback(
    (sesion) => {
      if (!sesion || sesion.finalizando) return;
      sesion.finalizando = true;
      sesion.fin = Date.now();
      if (montadoRef.current) {
        setListening(false);
        setProcessing(true);
      }
      if (sesion.recorder.state !== "inactive") {
        sesion.recorder.stop(); // onstop → finalizar
      } else {
        finalizar(sesion);
      }
    },
    [finalizar],
  );

  const stopListening = useCallback(() => {
    intentoRef.current += 1;
    const sesion = sesionRef.current;
    if (sesion) detener(sesion);
    else setListening(false);
  }, [detener]);

  const resetTranscript = useCallback(() => {
    epochRef.current += 1;
    setTranscript("");
    setDudosas([]);
  }, []);

  const startListening = useCallback(
    // El idioma se toma de `language` (languageRef); `continuous` no aplica a Whisper.
    async () => {
      if (!puedeGrabarAudio()) {
        setError(nuevoError(VALIDATION_MESSAGES.ERROR.DICTADO_NO_SOPORTADO));
        return;
      }
      if (sesionRef.current) return; // ya hay una grabación en este campo

      const intento = (intentoRef.current += 1);
      const cancelado = () => intento !== intentoRef.current || !montadoRef.current;

      detenerActivo?.();
      setError(null);
      setStarting(true);
      let stream = null;
      try {
        const estado = await obtenerEstadoVoz();
        if (cancelado()) return;
        if (!estado?.disponible) {
          setError(
            nuevoError(
              estado?.habilitado === false
                ? VALIDATION_MESSAGES.ERROR.SERVICIO_VOZ_DESHABILITADO
                : VALIDATION_MESSAGES.ERROR.SERVICIO_VOZ_NO_DISPONIBLE,
            ),
          );
          return;
        }

        try {
          stream = await navigator.mediaDevices.getUserMedia({
            audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true },
          });
        } catch (e) {
          if (cancelado()) return;
          setError(
            nuevoError(
              e?.name === "NotAllowedError"
                ? VALIDATION_MESSAGES.ERROR.MICROFONO_DENEGADO
                : VALIDATION_MESSAGES.ERROR.MICROFONO_NO_DISPONIBLE,
            ),
          );
          return;
        }
        if (cancelado()) {
          stream.getTracks().forEach((pista) => pista.stop());
          return;
        }

        const mime = elegirMimeType();
        const recorder = new MediaRecorder(stream, {
          ...(mime ? { mimeType: mime } : {}),
          audioBitsPerSecond: VOICE_AUDIO_BPS,
        });
        const sesion = {
          recorder,
          stream,
          mime: recorder.mimeType || mime,
          chunks: [],
          epoch: epochRef.current,
          inicio: Date.now(),
          inflight: false,
          finalizando: false,
          partialTimer: null,
          maxTimer: null,
          detener: null,
        };
        sesion.detener = () => detener(sesion);

        recorder.ondataavailable = (evento) => {
          if (evento.data && evento.data.size > 0) sesion.chunks.push(evento.data);
        };
        recorder.onstop = () => finalizar(sesion);
        recorder.onerror = () => {
          setError(nuevoError(VALIDATION_MESSAGES.ERROR.ERROR_INICIAR_DICTADO));
          sesion.chunks = [];
          detener(sesion);
        };

        sesionRef.current = sesion;
        detenerActivo = sesion.detener;
        stream = null; // desde aquí la sesión es dueña del micrófono
        recorder.start(1000);
        setListening(true);

        if (VOICE_PARTIAL_MS > 0) {
          sesion.partialTimer = setInterval(() => {
            if ((Date.now() - sesion.inicio) / 1000 > VOICE_PARTIAL_MAX_SECONDS) return;
            transcribirSesion(sesion, false);
          }, VOICE_PARTIAL_MS);
        }
        sesion.maxTimer = setTimeout(() => detener(sesion), VOICE_MAX_SECONDS * 1000);
      } catch (e) {
        console.error("Error al iniciar el dictado:", e);
        if (montadoRef.current)
          setError(nuevoError(VALIDATION_MESSAGES.ERROR.ERROR_INICIAR_DICTADO));
      } finally {
        stream?.getTracks().forEach((pista) => pista.stop());
        if (montadoRef.current) setStarting(false);
      }
    },
    [detener, finalizar, transcribirSesion],
  );

  useEffect(() => {
    montadoRef.current = true;
    return () => {
      montadoRef.current = false;
      const sesion = sesionRef.current;
      if (sesion) {
        sesion.recorder.onstop = null; // se descarta: el campo ya no existe
        try {
          if (sesion.recorder.state !== "inactive") sesion.recorder.stop();
        } catch {
          /* ignore */
        }
        liberar(sesion);
        if (detenerActivo === sesion.detener) detenerActivo = null;
        sesionRef.current = null;
      }
    };
  }, []);

  return {
    transcript,
    listening,
    processing,
    starting,
    error,
    ultimoDictado,
    /** Palabras de baja confianza del último dictado: [{ palabra, probabilidad }] (HU044). */
    dudosas,
    resetTranscript,
    browserSupportsSpeechRecognition: puedeGrabarAudio(),
    startListening,
    stopListening,
  };
}
