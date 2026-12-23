import { useEffect, useState } from "react";
import { fechaConDia } from "../../utils/fecha";

const formatoHora = new Intl.DateTimeFormat("es-PE", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

/** Reloj digital con fecha; se actualiza cada segundo sin re-renderizar el resto de la página. */
export const RelojDigital = ({ className = "" }) => {
  const [ahora, setAhora] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setAhora(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      className={`text-center rounded-lg bg-sky-50 border border-sky-100 py-3 px-4 ${className}`}
      role="timer"
      aria-label="Hora actual"
    >
      <div className="text-4xl font-semibold text-sky-900 tabular-nums tracking-wider">
        {formatoHora.format(ahora)}
      </div>
      <div className="mt-1 text-sm text-gray-600">{fechaConDia(ahora)}</div>
    </div>
  );
};

export default RelojDigital;
