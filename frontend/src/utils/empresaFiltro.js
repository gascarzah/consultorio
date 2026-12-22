/**
 * Empresa elegida por el SUPER para filtrar las lecturas. Se envía en la cabecera X-Empresa-Id;
 * el backend la ignora para cualquier otro rol y en peticiones que no son GET.
 */
const CLAVE = "empresaFiltroSuper";

export const HEADER_EMPRESA = "X-Empresa-Id";

export const getEmpresaFiltro = () => localStorage.getItem(CLAVE) || "";

export const setEmpresaFiltro = (idEmpresa) => {
  if (idEmpresa) localStorage.setItem(CLAVE, String(idEmpresa));
  else localStorage.removeItem(CLAVE);
};

export const esRolSuper = (rol) => String(rol?.nombre || "").toUpperCase() === "SUPER";
