import { describe, expect, it } from "vitest";
import { dudosasVigentes, elegirMimeType, extensionPorMime, idiomaCorto, ubicarPalabra } from "./voz";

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
    expect(dudosasVigentes("pieza 18 oclusal", dudosas)).toEqual([{ palabra: "pieza", probabilidad: 0.4 }]);
    expect(dudosasVigentes("texto", undefined)).toEqual([]);
  });
});
