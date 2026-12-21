import { describe, expect, it } from "vitest";
import { accionesDeComandos, describirComando, interpretarComandos } from "./comandosVoz";
import { estadoInicial, odontogramaReducer } from "./odontogramaModel";

describe("interpretarComandos", () => {
  it("interpreta pieza, superficie y procedimiento", () => {
    const { comandos, errores } = interpretarComandos("Pieza 18 oclusal resina.");
    expect(errores).toEqual([]);
    expect(comandos).toEqual([
      { piezas: [18], superficies: ["oclusal"], procId: "restoration", estado: "azul" },
    ]);
  });

  it("separa varios comandos y admite varias piezas y superficies", () => {
    const { comandos } = interpretarComandos(
      "Piezas 36 y 37 caries mesial y distal. Pieza 46 endodoncia en mal estado.",
    );
    expect(comandos).toEqual([
      { piezas: [36, 37], superficies: ["mesial", "distal"], procId: "caries", estado: "rojo" },
      { piezas: [46], superficies: [], procId: "root_canal", estado: "rojo" },
    ]);
  });

  it("acepta números en palabras, dígitos separados y tildes", () => {
    expect(interpretarComandos("pieza dieciocho, oclusal, sellante").comandos[0].piezas).toEqual([
      18,
    ]);
    expect(interpretarComandos("pieza treinta y seis corona").comandos[0].piezas).toEqual([36]);
    expect(interpretarComandos("pieza uno ocho oclusal resina").comandos[0].piezas).toEqual([18]);
    expect(interpretarComandos("Diente 4.6 extracción").comandos[0]).toMatchObject({
      piezas: [46],
      procId: "extraction",
    });
  });

  it("usa sinónimos de superficie y procedimiento", () => {
    const { comandos } = interpretarComandos(
      "pieza 11 palatina amalgama. pieza 21 tratamiento de conductos",
    );
    expect(comandos[0]).toMatchObject({ superficies: ["lingual"], procId: "restoration" });
    expect(comandos[1]).toMatchObject({ procId: "root_canal", superficies: [] });
  });

  it("respeta el estado fijo del procedimiento", () => {
    expect(interpretarComandos("pieza 16 oclusal caries buen estado").comandos[0].estado).toBe(
      "rojo",
    );
  });

  it("reporta lo que no puede interpretar", () => {
    expect(interpretarComandos("pieza 16 caries").errores[0].motivo).toMatch(/superficie/);
    expect(interpretarComandos("pieza 16 dolor").errores[0].motivo).toMatch(/procedimiento/);
    expect(interpretarComandos("pieza 16 oclusal caries resina").errores[0].motivo).toMatch(
      /más de un/,
    );
    expect(interpretarComandos("pieza 19 corona").errores[0].motivo).toMatch(
      /no es una pieza válida/i,
    );
    expect(interpretarComandos("resina oclusal").errores[0].motivo).toMatch(/número de pieza/);
  });

  it("texto vacío no produce nada", () => {
    expect(interpretarComandos("")).toEqual({ comandos: [], errores: [] });
  });
});

describe("describirComando y accionesDeComandos", () => {
  const comando = {
    piezas: [36, 37],
    superficies: ["mesial", "distal"],
    procId: "caries",
    estado: "rojo",
  };

  it("describe el comando en texto legible", () => {
    expect(describirComando(comando)).toBe("Piezas 36, 37 · mesial, distal · Caries (rojo)");
  });

  it("genera una acción por pieza y superficie", () => {
    expect(accionesDeComandos([comando])).toHaveLength(4);
    expect(
      accionesDeComandos([{ piezas: [46], superficies: [], procId: "crown", estado: "azul" }]),
    ).toEqual([{ tooth: 46, surface: null, procId: "crown", estado: "azul" }]);
  });
});

describe("odontogramaReducer applyMany", () => {
  it("aplica varios cambios como un solo paso de deshacer", () => {
    const acciones = accionesDeComandos(
      interpretarComandos("pieza 18 oclusal resina. pieza 46 corona").comandos,
    );
    const s = odontogramaReducer(estadoInicial, { type: "applyMany", acciones });
    expect(s.datos[18].oclusal).toEqual({ id: "restoration", estado: "azul" });
    expect(s.datos[46].pieza).toEqual({ id: "crown", estado: "azul" });
    expect(s.eventos).toHaveLength(2);
    expect(s.past).toHaveLength(1);
    expect(odontogramaReducer(s, { type: "undo" }).datos).toEqual({});
  });
});
