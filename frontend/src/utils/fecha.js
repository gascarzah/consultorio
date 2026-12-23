// Fechas en pantalla: siempre dd/mm/aaaa. Hacia el backend se sigue usando "YYYY-MM-DD".

const pad = (n) => String(n).padStart(2, "0");

const DIAS = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];

/** Date (hora local) → "YYYY-MM-DD". No usa toISOString, que pasaría a UTC y correría el día. */
export const aISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** "YYYY-MM-DD" (o ISO con hora) → Date a medianoche local; null si no es válida. */
export const deISO = (iso) => {
  if (!iso) return null;
  const [y, m, d] = String(iso).slice(0, 10).split("-").map(Number);
  return y && m && d ? new Date(y, m - 1, d) : null;
};

const aDate = (valor) => {
  if (!valor) return null;
  if (valor instanceof Date) return Number.isNaN(valor.getTime()) ? null : valor;
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(valor))) return deISO(valor);
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? null : d;
};

/** → "22/12/2026"; "" si no hay fecha válida. */
export const formatoFecha = (valor) => {
  const d = aDate(valor);
  return d ? `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}` : "";
};

/** → "22/12/2026 21:05"; "" si no hay fecha válida. */
export const formatoFechaHora = (valor) => {
  const d = aDate(valor);
  return d ? `${formatoFecha(d)} ${pad(d.getHours())}:${pad(d.getMinutes())}` : "";
};

/** → "Martes 22/12/2026"; "" si no hay fecha válida. */
export const fechaConDia = (valor) => {
  const d = aDate(valor);
  return d ? `${DIAS[d.getDay()]} ${formatoFecha(d)}` : "";
};
