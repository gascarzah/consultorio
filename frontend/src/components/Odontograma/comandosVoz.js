// Intérprete de comandos dictados para el odontograma (HU044).
// "Pieza 18 oclusal resina. Piezas 36 y 37 caries mesial y distal. 46 endodoncia en mal estado."
// Cada número FDI abre un comando; lo que sigue hasta el próximo número es su superficie,
// procedimiento y estado. Nada se aplica solo: la pantalla muestra lo interpretado y el
// profesional confirma.

import {
  LOWER_PERM,
  LOWER_TEMP,
  PROC_BY_ID,
  UPPER_PERM,
  UPPER_TEMP,
  surfaceName,
} from "./odontogramaModel";
import { sinTildes } from "../../utils/voz";

export const PIEZAS_VALIDAS = new Set([...UPPER_PERM, ...LOWER_PERM, ...UPPER_TEMP, ...LOWER_TEMP]);

const UNIDADES = {
  uno: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
};
const DECENAS = { treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80 };
const ESPECIALES = {
  once: 11,
  doce: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  dieciseis: 16,
  diecisiete: 17,
  dieciocho: 18,
  diecinueve: 19,
  veintiuno: 21,
  veintidos: 22,
  veintitres: 23,
  veinticuatro: 24,
  veinticinco: 25,
  veintiseis: 26,
  veintisiete: 27,
  veintiocho: 28,
  veintinueve: 29,
};
const NUMEROS = { ...ESPECIALES };
Object.entries(DECENAS).forEach(([d, vd]) => {
  Object.entries(UNIDADES).forEach(([u, vu]) => {
    NUMEROS[`${d} y ${u}`] = vd + vu;
  });
});
const RE_NUMERO = new RegExp(
  `\\b(${Object.keys(NUMEROS)
    .sort((a, b) => b.length - a.length)
    .join("|")})\\b`,
  "g",
);

const SUPERFICIES = {
  vestibular: "vestibular",
  bucal: "vestibular",
  labial: "vestibular",
  mesial: "mesial",
  oclusal: "oclusal",
  incisal: "oclusal",
  distal: "distal",
  lingual: "lingual",
  palatino: "lingual",
  palatina: "lingual",
  palatal: "lingual",
};

// Frases sin tildes ni conectores (se comparan contra el texto ya sin "de", "en", ...).
const PROCEDIMIENTOS = [
  ["tratamiento conductos", "root_canal"],
  ["tratamiento conducto", "root_canal"],
  ["extraccion indicada", "extraction"],
  ["endodoncia", "root_canal"],
  ["extraccion", "extraction"],
  ["exodoncia", "extraction"],
  ["caries", "caries"],
  ["restauracion", "restoration"],
  ["resina", "restoration"],
  ["amalgama", "restoration"],
  ["obturacion", "restoration"],
  ["ionomero", "restoration"],
  ["sellante", "sealant"],
  ["fractura", "fracture"],
  ["fracturada", "fracture"],
  ["corona", "crown"],
  ["implante", "implant"],
  ["ausente", "missing"],
];

const ESTADOS = [
  ["mal estado", "rojo"],
  ["defectuosa", "rojo"],
  ["defectuoso", "rojo"],
  ["rojo", "rojo"],
  ["buen estado", "azul"],
  ["realizada", "azul"],
  ["realizado", "azul"],
  ["azul", "azul"],
];

const PALABRA_PIEZA = new Set(["pieza", "piezas", "diente", "dientes"]);
// Conectores que no cuentan como "contenido" de un comando (permiten "piezas 16 y 17 ...").
const CONECTORES = new Set([
  "y",
  "e",
  "la",
  "las",
  "el",
  "los",
  "de",
  "del",
  "en",
  "con",
  "a",
  ...PALABRA_PIEZA,
]);

const digito = (tok) =>
  /^[1-8]$/.test(tok) ? Number(tok) : UNIDADES[tok] <= 8 ? UNIDADES[tok] : null;

function tokenizar(texto) {
  const normal = sinTildes(texto).replace(RE_NUMERO, (m) => String(NUMEROS[m]));
  return normal.split(/[^a-z0-9ñ]+/).filter(Boolean);
}

const contiene = (frase, texto) => new RegExp(`(^| )${frase}( |$)`).test(texto);

function interpretarGrupo(grupo) {
  const texto = grupo.tokens.join(" ");
  const procs = [
    ...new Set(PROCEDIMIENTOS.filter(([f]) => contiene(f, texto)).map(([, id]) => id)),
  ];
  const superficies = [...new Set(grupo.tokens.map((t) => SUPERFICIES[t]).filter(Boolean))];
  const estado = ESTADOS.find(([f]) => contiene(f, texto))?.[1] ?? null;
  const etiqueta = `Pieza ${grupo.piezas.join(", ")}${texto ? ` ${texto}` : ""}`;

  if (!procs.length)
    return { error: { texto: etiqueta, motivo: "No se reconoció el procedimiento." } };
  if (procs.length > 1) {
    return {
      error: { texto: etiqueta, motivo: "Hay más de un procedimiento: dicte uno por pieza." },
    };
  }
  const proc = PROC_BY_ID[procs[0]];
  if (proc.scope === "surface" && !superficies.length) {
    return {
      error: { texto: etiqueta, motivo: `Falta la superficie para ${proc.name.toLowerCase()}.` },
    };
  }
  return {
    comando: {
      piezas: grupo.piezas,
      superficies: proc.scope === "surface" ? superficies : [],
      procId: proc.id,
      estado: proc.fixed || estado || proc.defaultEstado || "azul",
    },
  };
}

/**
 * Interpreta el texto dictado.
 * @returns {{ comandos: Array<{piezas:number[], superficies:string[], procId:string, estado:string}>,
 *             errores: Array<{texto:string, motivo:string}> }}
 */
export function interpretarComandos(texto = "") {
  const tokens = tokenizar(texto);
  const grupos = [];
  const errores = [];
  let actual = null;

  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    let pieza = null;

    if (PALABRA_PIEZA.has(tok) && digito(tokens[i + 1] ?? "") && digito(tokens[i + 2] ?? "")) {
      const n = digito(tokens[i + 1]) * 10 + digito(tokens[i + 2]);
      if (PIEZAS_VALIDAS.has(n)) {
        pieza = n;
        i += 2;
      }
    } else if (/^\d{2}$/.test(tok)) {
      if (PIEZAS_VALIDAS.has(Number(tok))) pieza = Number(tok);
      else if (PALABRA_PIEZA.has(tokens[i - 1])) {
        errores.push({
          texto: `Pieza ${tok}`,
          motivo: "No es una pieza válida (FDI 11–48 o 51–85).",
        });
        actual = null;
        continue;
      }
    }

    if (pieza) {
      if (actual && !actual.tokens.length) {
        if (!actual.piezas.includes(pieza)) actual.piezas.push(pieza);
      } else {
        actual = { piezas: [pieza], tokens: [] };
        grupos.push(actual);
      }
    } else if (actual && !CONECTORES.has(tok)) {
      actual.tokens.push(tok);
    }
  }

  const comandos = [];
  grupos.forEach((g) => {
    const r = interpretarGrupo(g);
    if (r.comando) comandos.push(r.comando);
    else errores.push(r.error);
  });
  if (!grupos.length && tokens.length && !errores.length) {
    errores.push({ texto: texto.trim(), motivo: "No se reconoció ningún número de pieza." });
  }
  return { comandos, errores };
}

/** Texto legible de un comando: "Pieza 18 · oclusal · Restauración (azul)". */
export function describirComando(c) {
  const proc = PROC_BY_ID[c.procId]?.name || c.procId;
  const caras = c.superficies.length
    ? ` · ${c.superficies.map((s) => surfaceName(s).toLowerCase()).join(", ")}`
    : " · pieza completa";
  return `${c.piezas.length > 1 ? "Piezas" : "Pieza"} ${c.piezas.join(", ")}${caras} · ${proc} (${c.estado})`;
}

/** Lista de acciones "apply" para el reducer del odontograma. */
export function accionesDeComandos(comandos) {
  return comandos.flatMap((c) =>
    c.piezas.flatMap((tooth) =>
      c.superficies.length
        ? c.superficies.map((surface) => ({ tooth, surface, procId: c.procId, estado: c.estado }))
        : [{ tooth, surface: null, procId: c.procId, estado: c.estado }],
    ),
  );
}
