import { Calendar } from "primereact/calendar";
import { aISO, deISO } from "../utils/fecha";

/**
 * Selector de fecha que siempre muestra dd/mm/aaaa (el <input type="date"> nativo usa el formato
 * del idioma del navegador). Recibe y entrega "YYYY-MM-DD"; "" si se borra. Se nombra con un
 * <label htmlFor={id}> o envolviéndolo en un <label>.
 */
export const CampoFecha = ({
  id,
  name,
  value,
  onChange,
  min,
  max,
  disabled = false,
  className = "",
  inputClassName = "",
}) => (
  <Calendar
    inputId={id}
    name={name}
    value={deISO(value)}
    onChange={(e) => onChange(e.value instanceof Date ? aISO(e.value) : "")}
    minDate={deISO(min) ?? undefined}
    maxDate={deISO(max) ?? undefined}
    dateFormat="dd/mm/yy"
    placeholder="dd/mm/aaaa"
    locale="es"
    showButtonBar
    disabled={disabled}
    className={className}
    inputClassName={inputClassName}
  />
);

export default CampoFecha;
