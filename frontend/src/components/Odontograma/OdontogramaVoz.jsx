import { useCallback, useMemo, useRef, useState } from "react";
import VoiceTextArea from "../VoiceDictationField";
import { accionesDeComandos, describirComando, interpretarComandos } from "./comandosVoz";

const CLAVE_AUTO = "odontogramaVozAuto";

// Por defecto el médico confirma cada dictado; puede activar que se aplique solo al terminar.
const leerAuto = () => {
  try {
    return localStorage.getItem(CLAVE_AUTO) === "1";
  } catch {
    return false;
  }
};

/**
 * Dictado de hallazgos para el odontograma (HU044).
 * - Por defecto el texto dictado o escrito queda editable y solo se aplica con el botón (confirmación).
 * - Si el médico activa "Aplicar al terminar de dictar", el resultado final de Whisper se interpreta y
 *   se dibuja solo; se puede revertir con "Deshacer último dictado" (un solo paso del historial).
 * En ambos casos el cambio queda en deshacer/rehacer y sin guardar.
 */
export function OdontogramaVoz({
  idCita = null,
  onAplicar,
  onDeshacerDictado,
  puedeDeshacerDictado = false,
}) {
  const [texto, setTexto] = useState("");
  const [auto, setAuto] = useState(leerAuto);
  const [ultimo, setUltimo] = useState(null); // { aplicados: string[], errores: [{texto, motivo}] }
  const { comandos, errores } = useMemo(() => interpretarComandos(texto), [texto]);

  const autoRef = useRef(auto);
  autoRef.current = auto;
  const onAplicarRef = useRef(onAplicar);
  onAplicarRef.current = onAplicar;

  const cambiarAuto = (valor) => {
    setAuto(valor);
    try {
      localStorage.setItem(CLAVE_AUTO, valor ? "1" : "0");
    } catch {
      /* sin almacenamiento: solo vale para esta sesión */
    }
  };

  const aplicar = () => {
    if (!comandos.length) return;
    onAplicar(accionesDeComandos(comandos), comandos);
    setUltimo(null);
    setTexto("");
  };

  // Resultado final de Whisper (nunca los parciales): se aplica lo válido y se informa lo demás.
  const dictadoFinal = useCallback((dictado) => {
    if (!autoRef.current) return;
    const r = interpretarComandos(dictado);
    if (!r.comandos.length && !r.errores.length) return;
    if (r.comandos.length) {
      onAplicarRef.current(accionesDeComandos(r.comandos), r.comandos);
    }
    setUltimo({ aplicados: r.comandos.map(describirComando), errores: r.errores });
    setTexto("");
  }, []);

  const deshacer = () => {
    onDeshacerDictado?.();
    setUltimo(null);
  };

  const aplicados = puedeDeshacerDictado ? (ultimo?.aplicados ?? []) : [];
  const erroresUltimo = ultimo?.errores ?? [];

  return (
    <div className="odo-voz">
      <VoiceTextArea
        id="odontograma-comando"
        name="odontogramaComando"
        label="Dictar hallazgos"
        rows={2}
        value={texto}
        onChange={setTexto}
        idCita={idCita}
        onDictadoFinal={dictadoFinal}
        placeholder='Ej.: "Pieza 18 oclusal resina. Piezas 36 y 37 caries mesial. Pieza 46 endodoncia en mal estado."'
      />

      <label className="mt-2 flex items-center gap-2 text-xs text-slate-700">
        <input
          type="checkbox"
          checked={auto}
          onChange={(e) => cambiarAuto(e.target.checked)}
          aria-label="Aplicar al terminar de dictar"
        />
        Aplicar al terminar de dictar (se puede deshacer)
      </label>

      {(aplicados.length > 0 || erroresUltimo.length > 0) && (
        <div className="mt-2 space-y-1 text-xs" role="status">
          {aplicados.map((a, i) => (
            <p key={`a-${i}`} className="text-emerald-700">
              ✓ Aplicado: {a}
            </p>
          ))}
          {erroresUltimo.map((e, i) => (
            <p key={`u-${i}`} className="text-amber-700">
              ⚠ No aplicado — {e.texto}: {e.motivo}
            </p>
          ))}
          <div className="flex flex-wrap gap-2 pt-1">
            {aplicados.length > 0 && (
              <button type="button" className="odo-btn" onClick={deshacer}>
                Deshacer último dictado
              </button>
            )}
            <button type="button" className="odo-btn" onClick={() => setUltimo(null)}>
              Cerrar aviso
            </button>
          </div>
        </div>
      )}

      {texto.trim() && (
        <div className="mt-2 space-y-1 text-xs">
          {comandos.map((c, i) => (
            <p key={`c-${i}`} className="text-emerald-700">
              ✓ {describirComando(c)}
            </p>
          ))}
          {errores.map((e, i) => (
            <p key={`e-${i}`} className="text-amber-700">
              ⚠ {e.texto}: {e.motivo}
            </p>
          ))}
          <div className="flex flex-wrap gap-2 pt-1">
            <button type="button" className="odo-btn" disabled={!comandos.length} onClick={aplicar}>
              Aplicar {comandos.length} hallazgo(s)
            </button>
            <button type="button" className="odo-btn" onClick={() => setTexto("")}>
              Descartar
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default OdontogramaVoz;
