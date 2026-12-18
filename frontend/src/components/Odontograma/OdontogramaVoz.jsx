import { useMemo, useState } from "react";
import VoiceTextArea from "../VoiceDictationField";
import { accionesDeComandos, describirComando, interpretarComandos } from "./comandosVoz";

/**
 * Dictado de hallazgos para el odontograma (HU044): el texto queda editable, se muestra lo
 * interpretado y solo se aplica al confirmar (queda en deshacer/rehacer y sin guardar).
 */
export function OdontogramaVoz({ idCita = null, onAplicar }) {
  const [texto, setTexto] = useState("");
  const { comandos, errores } = useMemo(() => interpretarComandos(texto), [texto]);

  const aplicar = () => {
    if (!comandos.length) return;
    onAplicar(accionesDeComandos(comandos), comandos);
    setTexto("");
  };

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
        placeholder='Ej.: "Pieza 18 oclusal resina. Piezas 36 y 37 caries mesial. Pieza 46 endodoncia en mal estado."'
      />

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
          <div className="flex gap-2 pt-1">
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
