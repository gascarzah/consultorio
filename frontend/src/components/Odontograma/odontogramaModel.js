// Modelo del odontograma geométrico: piezas FDI, procedimientos, reglas puras y reducer.
// Estado: datos = { "16": { oclusal: {id, estado}, pieza: {id, estado}, ... } }
//   - claves de superficie: vestibular | mesial | oclusal | distal | lingual
//   - clave "pieza": hallazgo de la pieza completa (corona, ausente, ...)
//   - estado: "rojo" (patología / mal estado) | "azul" (buen estado / realizado)

export const UPPER_PERM = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
export const LOWER_PERM = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
export const UPPER_TEMP = [55, 54, 53, 52, 51, 61, 62, 63, 64, 65];
export const LOWER_TEMP = [85, 84, 83, 82, 81, 71, 72, 73, 74, 75];

export const ESTADO_COLOR = { rojo: "#ef4444", azul: "#3b82f6" };

export const SURFACES = [
  { id: "vestibular", name: "Vestibular", key: "V" },
  { id: "mesial", name: "Mesial", key: "M" },
  { id: "oclusal", name: "Oclusal / incisal", key: "O" },
  { id: "distal", name: "Distal", key: "D" },
  { id: "lingual", name: "Lingual / palatino", key: "L" },
];

// scope: "surface" (se pinta una cara) | "tooth" (afecta a la pieza completa)
// fixed: estado fijo; si no existe, el usuario elige rojo/azul.
export const PROCEDURES = [
  { id: "caries", name: "Caries", code: "CD", scope: "surface", fixed: "rojo" },
  { id: "restoration", name: "Restauración", code: "R", scope: "surface", defaultEstado: "azul" },
  { id: "sealant", name: "Sellante", code: "S", scope: "surface", fixed: "azul" },
  { id: "fracture", name: "Fractura", code: "FR", scope: "surface", fixed: "rojo" },
  { id: "crown", name: "Corona", code: "CMC", scope: "tooth", defaultEstado: "azul" },
  { id: "root_canal", name: "Endodoncia", code: "TC", scope: "tooth", defaultEstado: "azul" },
  { id: "implant", name: "Implante", code: "IM", scope: "tooth", fixed: "azul" },
  { id: "missing", name: "Ausente", code: "DEX", scope: "tooth", fixed: "azul" },
  { id: "extraction", name: "Extracción indicada", code: "EX", scope: "tooth", fixed: "rojo" },
];

export const PROC_BY_ID = Object.fromEntries(PROCEDURES.map((p) => [p.id, p]));

const NOMBRES_PERM = {
  1: "Incisivo central",
  2: "Incisivo lateral",
  3: "Canino",
  4: "Primer premolar",
  5: "Segundo premolar",
  6: "Primer molar",
  7: "Segundo molar",
  8: "Tercer molar",
};
const NOMBRES_TEMP = {
  1: "Incisivo central",
  2: "Incisivo lateral",
  3: "Canino",
  4: "Primer molar",
  5: "Segundo molar",
};
const CUADRANTES = {
  1: "superior derecho",
  2: "superior izquierdo",
  3: "inferior izquierdo",
  4: "inferior derecho",
  5: "superior derecho (temporal)",
  6: "superior izquierdo (temporal)",
  7: "inferior izquierdo (temporal)",
  8: "inferior derecho (temporal)",
};

export function toothName(tooth) {
  const q = Math.floor(tooth / 10);
  const u = tooth % 10;
  const base = q >= 5 ? NOMBRES_TEMP[u] : NOMBRES_PERM[u];
  return `${base} ${CUADRANTES[q]}`;
}

/** Superficie que corresponde a cada lado del cuadrado según arcada y cuadrante. */
export function surfaceMap(tooth, arch) {
  const q = Math.floor(tooth / 10);
  // Cuadrantes 1,4,5,8 quedan a la izquierda de la línea media: allí el lado izquierdo es distal.
  const leftIsDistal = [1, 4, 5, 8].includes(q);
  return {
    top: arch === "upper" ? "vestibular" : "lingual",
    bottom: arch === "upper" ? "lingual" : "vestibular",
    left: leftIsDistal ? "distal" : "mesial",
    right: leftIsDistal ? "mesial" : "distal",
    center: "oclusal",
  };
}

export const surfaceName = (id) => SURFACES.find((s) => s.id === id)?.name || id;

// ---------------------------------------------------------------------------
// Reglas puras
// ---------------------------------------------------------------------------

const evento = (tooth, key, cell, accion) => ({
  pieza: Number(tooth),
  superficie: key === "pieza" ? null : key,
  procedimiento: cell.id,
  estado: cell.estado || null,
  accion,
});

function conCelda(datos, tooth, key, cell) {
  const actual = { ...(datos[tooth] || {}) };
  if (cell) actual[key] = cell;
  else delete actual[key];
  const siguiente = { ...datos };
  if (Object.keys(actual).length) siguiente[tooth] = actual;
  else delete siguiente[tooth];
  return siguiente;
}

export function aplicarProcedimiento(datos, { tooth, surface, procId, estado }) {
  const proc = PROC_BY_ID[procId];
  if (!proc) return { datos, events: [] };
  const key = proc.scope === "tooth" ? "pieza" : surface;
  if (!key) return { datos, events: [] };
  const previo = datos[tooth]?.[key];
  const nuevo = { id: proc.id, estado: proc.fixed || estado || proc.defaultEstado || "azul" };
  if (previo && previo.id === nuevo.id && previo.estado === nuevo.estado) {
    return { datos, events: [] };
  }
  const events = [];
  if (previo) events.push(evento(tooth, key, previo, "QUITAR"));
  events.push(evento(tooth, key, nuevo, "APLICAR"));
  return { datos: conCelda(datos, tooth, key, nuevo), events };
}

/**
 * Borra el hallazgo de la superficie indicada; si no hay, el de la pieza completa.
 * Sin superficie: borra el de la pieza completa y, si no hay, todos los de superficie.
 */
export function borrarHallazgo(datos, { tooth, surface }) {
  const celdas = datos[tooth];
  if (!celdas) return { datos, events: [] };
  let claves;
  if (surface) claves = celdas[surface] ? [surface] : celdas.pieza ? ["pieza"] : [];
  else claves = celdas.pieza ? ["pieza"] : Object.keys(celdas);
  let siguiente = datos;
  const events = [];
  claves.forEach((k) => {
    events.push(evento(tooth, k, celdas[k], "QUITAR"));
    siguiente = conCelda(siguiente, tooth, k, null);
  });
  return { datos: siguiente, events };
}

/** Eventos necesarios para pasar de `a` a `b` (para "editar a partir de una versión"). */
export function diferencias(a, b) {
  const aplanar = (datos) => {
    const out = {};
    Object.entries(datos || {}).forEach(([tooth, celdas]) => {
      Object.entries(celdas || {}).forEach(([key, cell]) => {
        out[`${tooth}|${key}`] = { tooth, key, cell };
      });
    });
    return out;
  };
  const fa = aplanar(a);
  const fb = aplanar(b);
  const events = [];
  Object.entries(fa).forEach(([k, v]) => {
    const n = fb[k];
    if (!n || n.cell.id !== v.cell.id || n.cell.estado !== v.cell.estado) {
      events.push(evento(v.tooth, v.key, v.cell, "QUITAR"));
    }
  });
  Object.entries(fb).forEach(([k, v]) => {
    const o = fa[k];
    if (!o || o.cell.id !== v.cell.id || o.cell.estado !== v.cell.estado) {
      events.push(evento(v.tooth, v.key, v.cell, "APLICAR"));
    }
  });
  return events;
}

// ---------------------------------------------------------------------------
// Reducer con deshacer / rehacer
// ---------------------------------------------------------------------------

export const estadoInicial = { origen: null, datos: {}, eventos: [], past: [], future: [] };

const instantanea = (s) => ({ datos: s.datos, eventos: s.eventos });
const MAX_HISTORIA = 100;

// `origen` marca de dónde vino el último cambio ("voz" = dictado). Deshacer, rehacer, cargar y
// guardar lo limpian: así la pantalla sabe si el último paso fue un dictado que se puede revertir.
function registrar(state, resultado, origen = null) {
  if (!resultado.events.length) return state;
  const ahora = new Date().toISOString();
  return {
    origen,
    datos: resultado.datos,
    eventos: [...state.eventos, ...resultado.events.map((e) => ({ ...e, fecha: ahora }))],
    past: [...state.past.slice(-(MAX_HISTORIA - 1)), instantanea(state)],
    future: [],
  };
}

export function odontogramaReducer(state, action) {
  switch (action.type) {
    case "apply":
      return registrar(state, aplicarProcedimiento(state.datos, action));
    case "applyMany": {
      // Varios cambios como un solo paso de deshacer (comandos por voz).
      const resultado = (action.acciones || []).reduce(
        (acc, a) => {
          const r = aplicarProcedimiento(acc.datos, a);
          return { datos: r.datos, events: [...acc.events, ...r.events] };
        },
        { datos: state.datos, events: [] },
      );
      return registrar(state, resultado, "voz");
    }
    case "erase":
      return registrar(state, borrarHallazgo(state.datos, action));
    case "undo": {
      if (!state.past.length) return state;
      const previo = state.past[state.past.length - 1];
      return {
        ...previo,
        past: state.past.slice(0, -1),
        future: [instantanea(state), ...state.future],
      };
    }
    case "redo": {
      if (!state.future.length) return state;
      const [siguiente, ...resto] = state.future;
      return {
        ...siguiente,
        past: [...state.past, instantanea(state)],
        future: resto,
      };
    }
    case "load":
      return { ...estadoInicial, datos: action.datos || {} };
    case "loadEditable": {
      const events = diferencias(state.datos, action.datos).map((e) => ({
        ...e,
        fecha: new Date().toISOString(),
      }));
      return {
        datos: action.datos || {},
        eventos: [...state.eventos, ...events],
        past: [...state.past, instantanea(state)],
        future: [],
      };
    }
    case "saved":
      return { ...state, origen: null, eventos: [], past: [], future: [] };
    default:
      return state;
  }
}
