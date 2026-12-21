import { describe, expect, it } from "vitest";
import {
  distanciaEdicion,
  dudosasVigentes,
  elegirMimeType,
  extensionPorMime,
  idiomaCorto,
  medirCorreccion,
  ubicarPalabra,
} from "./voz";

describe("elegirMimeType", () => {
  it("prefiere webm/opus cuando el navegador lo soporta", () => {
    const Fake = { isTypeSupported: () => true };
    expect(elegirMimeType(Fake)).toBe("audio/webm;codecs=opus");
  });

  it("cae al siguiente formato soportado", () => {
    const Fake = { isTypeSupported: (m) => m === "audio/mp4" };
    expect(elegirMimeType(Fake)).toBe("audio/mp4");
  });

  it("devuelve cadena vacía si no hay soporte o MediaRecorder", () => {
    expect(elegirMimeType({ isTypeSupported: () => false })).toBe("");
    expect(elegirMimeType(undefined)).toBe("");
    expect(elegirMimeType({})).toBe("");
  });
});

describe("extensionPorMime", () => {
  it("mapea el tipo MIME a la extensión del archivo", () => {
    expect(extensionPorMime("audio/webm;codecs=opus")).toBe("webm");
    expect(extensionPorMime("audio/ogg;codecs=opus")).toBe("ogg");
    expect(extensionPorMime("audio/mp4")).toBe("m4a");
    expect(extensionPorMime("")).toBe("webm");
  });
});

describe("idiomaCorto", () => {
  it("reduce la región del idioma", () => {
    expect(idiomaCorto("es-PE")).toBe("es");
    expect(idiomaCorto("EN-us")).toBe("en");
    expect(idiomaCorto("")).toBe("es");
    expect(idiomaCorto(undefined)).toBe("es");
  });
});

describe("ubicarPalabra", () => {
  it("encuentra la última aparición como palabra completa, sin tildes ni mayúsculas", () => {
    const texto = "Pulpitis previa. Dolor y pulpitis en pieza 36";
    expect(ubicarPalabra(texto, "pulpitis")).toEqual([25, 33]);
    expect(ubicarPalabra("Radiografía periapical", "radiografia")).toEqual([0, 11]);
  });

  it("no confunde partes de otra palabra", () => {
    expect(ubicarPalabra("mesiales", "mesial")).toBeNull();
    expect(ubicarPalabra("caries mesial", "")).toBeNull();
  });
});

describe("dudosasVigentes", () => {
  it("descarta las palabras que el usuario ya corrigió", () => {
    const dudosas = [
      { palabra: "ocluzal", probabilidad: 0.3 },
      { palabra: "pieza", probabilidad: 0.4 },
    ];
    expect(dudosasVigentes("pieza 18 oclusal", dudosas)).toEqual([
      { palabra: "pieza", probabilidad: 0.4 },
    ]);
    expect(dudosasVigentes("texto", undefined)).toEqual([]);
  });
});

describe("distanciaEdicion", () => {
  it("cuenta inserciones, borrados y sustituciones de un carácter", () => {
    expect(distanciaEdicion("kitten", "sitting")).toBe(3);
    expect(distanciaEdicion("caries ocluzal", "caries oclusal")).toBe(1);
    expect(distanciaEdicion("pieza 18", "pieza 18 mesial")).toBe(7);
    expect(distanciaEdicion("dolor agudo", "dolor")).toBe(6);
  });

  it("es cero para textos iguales y la longitud del otro si uno está vacío", () => {
    expect(distanciaEdicion("igual", "igual")).toBe(0);
    expect(distanciaEdicion("", "abc")).toBe(3);
    expect(distanciaEdicion("abc", "")).toBe(3);
    expect(distanciaEdicion(undefined, null)).toBe(0);
  });

  it("distingue mayúsculas y tildes (también son correcciones)", () => {
    expect(distanciaEdicion("radiografia", "Radiografía")).toBe(2);
  });

  it("devuelve null si el cálculo excede el límite", () => {
    expect(distanciaEdicion("abcd", "wxyz", 10)).toBeNull();
    // El prefijo y sufijo comunes no cuentan para el límite.
    expect(distanciaEdicion("aaaa-x-aaaa", "aaaa-y-aaaa", 1)).toBe(1);
  });
});

describe("medirCorreccion", () => {
  it("mide solo el fragmento que sigue al texto previo", () => {
    expect(
      medirCorreccion({
        base: "Paciente refiere dolor.",
        dictado: "caries ocluzal en pieza 36",
        textoFinal: "Paciente refiere dolor. caries oclusal en pieza 36",
      }),
    ).toEqual({ caracteresCorregidos: 1, caracteresFinales: 26 });
  });

  it("sin edición da cero corregidos", () => {
    expect(medirCorreccion({ base: "", dictado: "pulpitis", textoFinal: "pulpitis" })).toEqual({
      caracteresCorregidos: 0,
      caracteresFinales: 8,
    });
  });

  it("cuenta lo que el usuario agrega después del dictado", () => {
    expect(
      medirCorreccion({ base: "", dictado: "pieza 18", textoFinal: "pieza 18 mesial" }),
    ).toEqual({
      caracteresCorregidos: 7,
      caracteresFinales: 15,
    });
  });

  it("no mide si el usuario cambió el texto previo, borró el dictado o no hubo dictado", () => {
    expect(
      medirCorreccion({
        base: "Motivo: dolor",
        dictado: "agudo",
        textoFinal: "Motivo: molestia agudo",
      }),
    ).toBeNull();
    expect(
      medirCorreccion({ base: "Motivo:", dictado: "agudo", textoFinal: "Motivo:   " }),
    ).toBeNull();
    expect(medirCorreccion({ base: "", dictado: "agudo", textoFinal: "" })).toBeNull();
    expect(medirCorreccion({ base: "", dictado: "  ", textoFinal: "algo" })).toBeNull();
    expect(medirCorreccion()).toBeNull();
  });
});
