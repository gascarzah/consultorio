import { useEffect, useState } from "react";
import clienteAxios from "../config/axios";

/** Selector de empresa para el SUPER. "Todas" = sin filtro. */
const FiltroEmpresaSuper = ({ value, onChange }) => {
  const [empresas, setEmpresas] = useState([]);

  useEffect(() => {
    clienteAxios
      .get("/empresas", { sinFiltroEmpresa: true })
      .then(({ data }) => setEmpresas(Array.isArray(data) ? data : []))
      .catch(() => setEmpresas([]));
  }, []);

  return (
    <label className="flex items-center gap-2 text-sm text-gray-600">
      <span className="hidden md:inline">Empresa</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="p-2 border rounded-lg bg-gray-50 text-sm"
        aria-label="Filtrar por empresa"
      >
        <option value="">Todas</option>
        {empresas.map((e) => (
          <option key={e.idEmpresa} value={String(e.idEmpresa)}>
            {e.nombre}
          </option>
        ))}
      </select>
    </label>
  );
};

export default FiltroEmpresaSuper;
