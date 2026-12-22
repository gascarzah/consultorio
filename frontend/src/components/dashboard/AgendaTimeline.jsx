import { Link } from "react-router-dom";

const SLOT_PX = 28;
const DEFAULT_START = 8 * 60;
const DEFAULT_END = 19 * 60;

const COLORES = ["#0284c7", "#0f766e", "#b45309", "#7c3aed", "#be123c", "#0369a1"];

function fechaLocalISO(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function etiquetaFecha(iso) {
  if (!iso || iso.length < 10) return "";
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}

/** "08:00 - 08:30" o "08:00" → minutos desde medianoche. */
export function parseHorario(descripcion) {
  if (!descripcion) return null;
  const matches = [...String(descripcion).matchAll(/(\d{1,2}):(\d{2})/g)];
  if (!matches.length) return null;
  const start = Number(matches[0][1]) * 60 + Number(matches[0][2]);
  if (Number.isNaN(start)) return null;
  let end = matches[1] ? Number(matches[1][1]) * 60 + Number(matches[1][2]) : start + 30;
  if (Number.isNaN(end) || end <= start) end = start + 30;
  return { start, end };
}

function minutosAhora() {
  const now = new Date();
  return now.getHours() * 60 + now.getMinutes();
}

function hhmm(minutos) {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function aplanar(listado) {
  const medicos = [];
  const eventos = [];
  (listado || []).forEach((grupo) => {
    const medico = grupo?.medico || "Sin médico";
    if (!medicos.includes(medico)) medicos.push(medico);
    (grupo?.citados || []).forEach((cita, index) => {
      const rango = parseHorario(cita?.horario);
      if (!rango) return;
      eventos.push({
        key: `${cita.idCita ?? medico}-${index}`,
        medico,
        paciente: cita.paciente || "Sin paciente",
        horario: cita.horario,
        idCita: cita.idCita,
        numeroDocumento: cita.numeroDocumento,
        ...rango,
      });
    });
  });
  return { medicos, eventos };
}

export const AgendaTimeline = ({ listado = [], fecha, soloPropias = false }) => {
  const { medicos, eventos } = aplanar(listado);
  const hoy = fechaLocalISO();
  const esHoy = !fecha || fecha === hoy;

  let inicio = DEFAULT_START;
  let fin = DEFAULT_END;
  eventos.forEach((ev) => {
    inicio = Math.min(inicio, ev.start);
    fin = Math.max(fin, ev.end);
  });
  inicio = Math.floor(inicio / 30) * 30;
  fin = Math.ceil(fin / 30) * 30;
  if (fin <= inicio) fin = inicio + 60;

  const alto = ((fin - inicio) / 30) * SLOT_PX;
  const marcas = [];
  for (let m = inicio; m <= fin; m += 30) marcas.push(m);

  const ahora = minutosAhora();
  const mostrarAhora = esHoy && ahora >= inicio && ahora <= fin;
  const topAhora = ((ahora - inicio) / 30) * SLOT_PX;

  const columnas = Math.max(medicos.length, 1);

  return (
    <div>
      <p className="mb-3 text-sm text-gray-600">
        {esHoy ? "Hoy" : etiquetaFecha(fecha)}
        {medicos.length === 0
          ? " · sin citas en esta fecha"
          : soloPropias
            ? ""
            : ` · ${medicos.length} médico${medicos.length === 1 ? "" : "s"} con citas`}
      </p>

      {medicos.length > 1 && (
        <div
          className="mb-2 ml-14 grid gap-2"
          style={{ gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }}
        >
          {medicos.map((medico, i) => (
            <div key={medico} className="truncate text-xs font-medium text-gray-700" title={medico}>
              <span
                className="mr-1 inline-block h-2 w-2 rounded-full"
                style={{ background: COLORES[i % COLORES.length] }}
              />
              {medico}
            </div>
          ))}
        </div>
      )}

      <div
        className="relative overflow-auto rounded-lg border border-gray-200"
        style={{ maxHeight: 520 }}
      >
        <div className="relative" style={{ height: alto }}>
          {marcas.map((m) => {
            const top = ((m - inicio) / 30) * SLOT_PX;
            const horaEnPunto = m % 60 === 0;
            return (
              <div key={m} className="absolute left-0 right-0" style={{ top }}>
                <span
                  className={`absolute left-0 w-14 -translate-y-1/2 pl-2 text-[11px] ${horaEnPunto ? "font-medium text-gray-700" : "text-gray-400"}`}
                >
                  {horaEnPunto ? hhmm(m) : ""}
                </span>
                <div
                  className={`ml-14 border-t ${horaEnPunto ? "border-gray-200" : "border-gray-100"}`}
                />
              </div>
            );
          })}

          <div
            className="absolute bottom-0 right-0 top-0 ml-14 grid"
            style={{ left: 0, gridTemplateColumns: `repeat(${columnas}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columnas }).map((_, col) => (
              <div key={col} className={col > 0 ? "border-l border-gray-100" : ""} />
            ))}
          </div>

          {eventos.map((ev) => {
            const col = Math.max(medicos.indexOf(ev.medico), 0);
            const top = ((ev.start - inicio) / 30) * SLOT_PX;
            const height = Math.max(((ev.end - ev.start) / 30) * SLOT_PX - 2, 22);
            const color = COLORES[col % COLORES.length];
            const left = `calc(3.5rem + (100% - 3.5rem) * ${col} / ${columnas} + 4px)`;
            const width = `calc((100% - 3.5rem) / ${columnas} - 8px)`;
            const contenido = (
              <>
                <span className="block truncate text-xs font-semibold">{ev.paciente}</span>
                <span className="block truncate text-[11px] opacity-90">
                  {hhmm(ev.start)}–{hhmm(ev.end)}
                  {medicos.length === 1 ? ` · ${ev.medico}` : ""}
                </span>
              </>
            );
            const clase = "absolute overflow-hidden rounded px-2 py-1 text-white";
            const estilo = { top, height, left, width, background: color };
            if (ev.idCita) {
              return (
                <Link
                  key={ev.key}
                  to={`/dashboard/agregar-consulta/${ev.idCita}/${encodeURIComponent(ev.numeroDocumento ?? "")}`}
                  className={clase}
                  style={estilo}
                  title={`${ev.paciente} · ${ev.medico} · ${ev.horario}`}
                >
                  {contenido}
                </Link>
              );
            }
            return (
              <div key={ev.key} className={clase} style={estilo} title={ev.horario}>
                {contenido}
              </div>
            );
          })}

          {mostrarAhora && (
            <div
              className="pointer-events-none absolute left-12 right-0 z-10"
              style={{ top: topAhora }}
            >
              <div className="relative border-t-2 border-red-500">
                <span className="absolute -left-1 -top-1 h-2.5 w-2.5 rounded-full bg-red-500" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
