import { VALIDATION_MESSAGES } from "../utils/ValidationMessages";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { useChromeSpeech } from "../hooks/useChromeSpeech";
import { useWhisperSpeech } from "../hooks/useWhisperSpeech";
import { VOICE_ENGINE } from "../config/voz";
import { dudosasVigentes, medirCorreccion, ubicarPalabra } from "../utils/voz";
import { registrarCorreccionDictado, registrarDictado } from "../utils/vozApi";

/** Motor de dictado fijo por configuración (VITE_VOICE_ENGINE): no cambia durante la sesión. */
const useMotorVoz = VOICE_ENGINE === "chrome" ? useChromeSpeech : useWhisperSpeech;

const SIN_DUDOSAS = [];

/**
 * Textarea con dictado por voz.
 * Por defecto transcribe con whisper-service (local, vía backend); con VITE_VOICE_ENGINE=chrome
 * usa la Web Speech API del navegador. API de uso alineada a consultorio-frontend / VoiceTextArea.
 */
export const VoiceTextArea = ({
  id,
  name,
  label,
  value = "",
  onChange,
  placeholder = "Escriba o dicte aquí...",
  rows = 4,
  className = "",
  disabled = false,
  language = "es-PE",
  idCita = null,
  /** Se llama con el texto dictado (solo lo dictado, sin el texto previo del campo) cuando llega
   *  el resultado final de Whisper. Nunca con parciales. No se dispara con el motor Chrome. */
  onDictadoFinal = null,
}) => {
  const {
    transcript,
    listening,
    processing,
    starting,
    error,
    ultimoDictado,
    dudosas = SIN_DUDOSAS,
    resetTranscript,
    browserSupportsSpeechRecognition,
    startListening,
    stopListening,
  } = useMotorVoz(language);

  const [isActive, setIsActive] = useState(false);
  const [ocultarDudosas, setOcultarDudosas] = useState(false);
  const textareaRef = useRef(null);

  useEffect(() => {
    setOcultarDudosas(false);
  }, [dudosas]);

  // Palabras de baja confianza (HU044): desaparecen al corregirlas en el texto.
  const dudosasPendientes = useMemo(
    () => (isActive || ocultarDudosas ? SIN_DUDOSAS : dudosasVigentes(value ?? "", dudosas)),
    [isActive, ocultarDudosas, value, dudosas],
  );

  const seleccionarPalabra = (palabra) => {
    const rango = ubicarPalabra(value ?? "", palabra);
    const campo = textareaRef.current;
    if (!rango || !campo) return;
    campo.focus();
    campo.setSelectionRange(rango[0], rango[1]);
  };
  const baseTextRef = useRef("");
  const onChangeRef = useRef(onChange);
  const startedRef = useRef(false);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!isActive) return;
    const base = (baseTextRef.current || "").trim();
    const spoken = (transcript || "").trim();
    const next = base && spoken ? `${base} ${spoken}` : spoken || base;
    if (typeof onChangeRef.current === "function") {
      onChangeRef.current(next);
    }
  }, [transcript, isActive]);

  useEffect(() => {
    if (listening) {
      startedRef.current = true;
      return;
    }
    // Mientras se transcribe el audio el campo sigue activo: el texto final llega después de detener.
    if (startedRef.current && isActive && !processing) {
      startedRef.current = false;
      setIsActive(false);
    }
  }, [listening, isActive, processing]);

  // Marcas de tiempo del dictado (HU043): se guardan al terminar; un fallo no afecta el formulario.
  const idCitaRef = useRef(idCita);
  idCitaRef.current = idCita;
  const campoRef = useRef(id || name);
  campoRef.current = id || name;
  const transcriptRef = useRef(transcript);
  transcriptRef.current = transcript;
  const valueRef = useRef(value);
  valueRef.current = value;
  const onDictadoFinalRef = useRef(onDictadoFinal);
  onDictadoFinalRef.current = onDictadoFinal;

  // Corrección manual (HU045): el texto dictado queda solo en memoria de este campo; al backend van
  // únicamente la distancia de edición y la longitud final.
  const correccionPendienteRef = useRef(null);

  const medirCorreccionPendiente = useCallback(() => {
    const pendiente = correccionPendienteRef.current;
    if (!pendiente) return;
    const medicion = medirCorreccion({
      base: pendiente.base,
      dictado: pendiente.dictado,
      textoFinal: valueRef.current ?? "",
    });
    if (!medicion) return;
    const clave = `${medicion.caracteresCorregidos}/${medicion.caracteresFinales}`;
    if (clave === pendiente.enviado) return;
    pendiente.enviado = clave;
    pendiente.idDictado
      .then((idDictado) => idDictado && registrarCorreccionDictado(idDictado, medicion))
      .catch((e) => console.warn("No se pudo registrar la corrección del dictado:", e?.message));
  }, []);

  // Al desmontar (p. ej. al guardar la consulta y salir) se mide el texto que quedó.
  useEffect(() => medirCorreccionPendiente, [medirCorreccionPendiente]);

  useEffect(() => {
    if (!ultimoDictado) return;
    const idDictado = registrarDictado({
      ...ultimoDictado,
      campo: campoRef.current || null,
      idCita: idCitaRef.current || null,
    })
      .then((r) => r?.idDictadoVoz ?? null)
      .catch((e) => {
        console.warn("No se pudo registrar el dictado:", e?.message);
        return null;
      });
    correccionPendienteRef.current = {
      idDictado,
      base: (baseTextRef.current || "").trim(),
      dictado: (transcriptRef.current || "").trim(),
      enviado: null,
    };
    // Después de que el efecto del transcript escribió el texto en el campo: quien lo reciba puede
    // consumirlo (p. ej. el odontograma lo aplica y vacía el campo).
    onDictadoFinalRef.current?.((transcriptRef.current || "").trim());
  }, [ultimoDictado]);

  // Errores del motor local (servicio caído, micrófono denegado, transcripción fallida).
  useEffect(() => {
    if (!error) return;
    toast.error(error.message);
    startedRef.current = false;
    setIsActive(false);
  }, [error]);

  const handleStart = () => {
    if (!browserSupportsSpeechRecognition) {
      toast.error(
        VOICE_ENGINE === "chrome"
          ? VALIDATION_MESSAGES.ERROR.DICTADO_SOLO_CHROME
          : VALIDATION_MESSAGES.ERROR.DICTADO_NO_SOPORTADO,
      );
      return;
    }
    try {
      medirCorreccionPendiente();
      correccionPendienteRef.current = null;
      baseTextRef.current = value || "";
      resetTranscript();
      startedRef.current = false;
      setIsActive(true);
      startListening({ continuous: true, language });
    } catch (error) {
      console.error("Error al iniciar dictado:", error);
      setIsActive(false);
      toast.error(VALIDATION_MESSAGES.ERROR.ERROR_INICIAR_DICTADO);
    }
  };

  // El campo sigue activo hasta que llega el texto final; el efecto de `listening` lo desactiva.
  const handleStop = () => {
    try {
      stopListening();
    } catch (error) {
      console.error("Error al detener dictado:", error);
      toast.error(VALIDATION_MESSAGES.ERROR.ERROR_DETENER_DICTADO);
    }
  };

  const handleClear = () => {
    try {
      stopListening();
      resetTranscript();
      setIsActive(false);
      startedRef.current = false;
      baseTextRef.current = "";
      correccionPendienteRef.current = null; // el dictado se descartó: no hay corrección que medir
      if (typeof onChange === "function") onChange("");
    } catch (error) {
      console.error("Error al limpiar dictado:", error);
      toast.error(VALIDATION_MESSAGES.ERROR.ERROR_LIMPIAR_DICTADO);
    }
  };

  const handleManualChange = (event) => {
    if (isActive) {
      // Lo escrito a mano manda: el resultado de Whisper que aún esté en camino se descarta.
      handleStop();
      setIsActive(false);
      startedRef.current = false;
    }
    if (typeof onChange === "function") onChange(event.target.value);
  };

  const recording = isActive && listening;
  const busy = processing || starting;

  return (
    <div className={className}>
      {label && (
        <label htmlFor={id || name} className="block text-sm font-medium text-gray-700 mb-1">
          {label}
        </label>
      )}

      {browserSupportsSpeechRecognition && !disabled && (
        <div className="flex items-center gap-2 mb-2">
          {recording ? (
            <button
              type="button"
              onClick={handleStop}
              className="px-3 py-1.5 rounded-md text-sm font-medium bg-red-500 text-white hover:bg-red-600 transition-colors"
            >
              Detener
            </button>
          ) : busy ? (
            <button
              type="button"
              disabled
              className="px-3 py-1.5 rounded-md text-sm font-medium bg-amber-500 text-white opacity-80 cursor-wait"
            >
              {processing ? "Transcribiendo..." : "Iniciando..."}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStart}
              className="px-3 py-1.5 rounded-md text-sm font-medium bg-green-500 text-white hover:bg-green-600 transition-colors"
            >
              Dictar
            </button>
          )}
          <button
            type="button"
            onClick={handleClear}
            className="px-3 py-1.5 rounded-md text-sm font-medium bg-gray-500 text-white hover:bg-gray-600 transition-colors"
          >
            Limpiar
          </button>
          <span
            className={`text-xs ${
              recording ? "text-red-500" : busy ? "text-amber-600" : "text-gray-400"
            }`}
          >
            {recording
              ? "Dictando..."
              : processing
                ? "Transcribiendo..."
                : starting
                  ? "Iniciando micrófono..."
                  : "Dictado detenido"}
          </span>
        </div>
      )}

      {!browserSupportsSpeechRecognition && (
        <p className="text-xs text-amber-700 mb-2">
          {VOICE_ENGINE === "chrome"
            ? "Este navegador no soporta dictado por voz. Use Chrome o escriba el texto manualmente."
            : "Este navegador no puede grabar audio (se necesita micrófono y HTTPS o localhost). Escriba el texto manualmente."}
        </p>
      )}

      <div className="relative">
        {recording && (
          <span className="absolute top-2 right-2 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-3 w-3 rounded-full bg-red-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500" />
          </span>
        )}
        <textarea
          ref={textareaRef}
          id={id || name}
          name={name}
          rows={rows}
          value={value ?? ""}
          onChange={handleManualChange}
          onBlur={medirCorreccionPendiente}
          disabled={disabled}
          placeholder={placeholder}
          className="w-full p-3 border border-gray-300 rounded-md focus:ring-2 focus:ring-sky-500 focus:border-transparent bg-gray-50"
        />
      </div>

      {dudosasPendientes.length > 0 && (
        <div
          role="status"
          className="mt-1 flex flex-wrap items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-1.5 text-xs text-amber-900"
        >
          <span className="font-medium">Revise (baja confianza):</span>
          {dudosasPendientes.map((d) => (
            <button
              key={d.palabra}
              type="button"
              onClick={() => seleccionarPalabra(d.palabra)}
              title={
                typeof d.probabilidad === "number"
                  ? `Confianza ${Math.round(d.probabilidad * 100)} %. Clic para seleccionarla en el texto.`
                  : "Clic para seleccionarla en el texto."
              }
              className="rounded bg-amber-200 px-1.5 py-0.5 font-medium hover:bg-amber-300"
            >
              {d.palabra}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setOcultarDudosas(true)}
            className="ml-auto text-amber-700 underline hover:text-amber-900"
          >
            Ocultar
          </button>
        </div>
      )}
    </div>
  );
};

export const VoiceDictationField = VoiceTextArea;
export default VoiceTextArea;
