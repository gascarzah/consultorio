import { InputText } from "primereact/inputtext";

const Icono = ({ d, className = "h-5 w-5" }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={d} />
  </svg>
);

const LUPA = "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z";
const EQUIS = "M6 18L18 6M6 6l12 12";
const INFO = "M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z";
const RECARGA =
  "M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15";

/**
 * Caja de búsqueda de los listados. `terminoActivo` es el texto ya aplicado (tras el debounce)
 * que se muestra como "Buscando: ...".
 */
export const BuscadorTabla = ({
  valor,
  onCambio,
  placeholder,
  terminoActivo,
  cargando = false,
}) => (
  <>
    <div className="search-input-container">
      <InputText
        value={valor}
        onChange={(e) => onCambio(e.target.value)}
        placeholder={placeholder}
        className="w-full"
        aria-label={placeholder}
      />
      <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
        <Icono d={LUPA} className="h-5 w-5 search-icon" />
      </div>
      {valor && (
        <button
          type="button"
          onClick={() => onCambio("")}
          className="absolute inset-y-0 right-0 pr-4 flex items-center clear-button"
          aria-label="Limpiar búsqueda"
          title="Limpiar búsqueda"
        >
          <Icono d={EQUIS} />
        </button>
      )}
    </div>
    {terminoActivo && (
      <div className="mt-2 text-sm text-sky-600 flex items-center">
        <Icono d={INFO} className="w-4 h-4 mr-1" />
        Buscando: &quot;{terminoActivo}&quot;
        {cargando && (
          <span className="ml-2 animate-spin">
            <Icono d={RECARGA} className="w-4 h-4" />
          </span>
        )}
      </div>
    )}
  </>
);
