import { describe, expect, it } from "vitest";
import * as Yup from "yup";
import {
  confirmacion,
  documentoSegunTipo,
  password,
  email,
  nombrePersona,
  rangoHorario,
  telefono,
  textoObligatorio,
} from "./reglas";

const valido = (schema, valor) => schema.isValidSync(valor);

describe("reglas de validación", () => {
  it("texto obligatorio rechaza solo espacios y respeta el máximo", () => {
    const r = textoObligatorio("obligatorio", 5);
    expect(valido(r, "   ")).toBe(false);
    expect(valido(r, "abc")).toBe(true);
    expect(valido(r, "abcdef")).toBe(false);
  });

  it("nombre de persona: obligatorio y sin filtro de caracteres (registros viejos)", () => {
    const r = nombrePersona("obligatorio");
    expect(valido(r, "María José")).toBe(true);
    expect(valido(r, "Íñiguez O'Brien")).toBe(true);
    expect(valido(r, "Prueba066321")).toBe(true);
    expect(valido(r, "   ")).toBe(false);
    expect(valido(r, "")).toBe(false);
    expect(valido(nombrePersona(null, { obligatorio: false }), "")).toBe(true);
  });

  it("documento: DNI de 8 dígitos y otros documentos de 5 a 20", () => {
    const r = Yup.object({ tipoDocumento: Yup.string(), numeroDocumento: documentoSegunTipo() });
    expect(valido(r, { tipoDocumento: "DNI", numeroDocumento: "41181761" })).toBe(true);
    expect(valido(r, { tipoDocumento: "DNI", numeroDocumento: "4118176" })).toBe(false);
    expect(valido(r, { tipoDocumento: "DNI", numeroDocumento: "4118176A" })).toBe(false);
    expect(valido(r, { tipoDocumento: "CE", numeroDocumento: "AB12345" })).toBe(true);
    expect(valido(r, { tipoDocumento: "CE", numeroDocumento: "AB1" })).toBe(false);
  });

  it("teléfono y email opcionales aceptan vacío pero no formatos inválidos", () => {
    expect(valido(telefono(), "")).toBe(true);
    expect(valido(telefono(), "987 654 321")).toBe(true);
    expect(valido(telefono(), "abc")).toBe(false);
    expect(valido(telefono({ obligatorio: true }), "")).toBe(false);
    expect(valido(email(), "")).toBe(true);
    expect(valido(email(), "no-es-correo")).toBe(false);
  });

  it("contraseña de 6 a 255 caracteres y confirmación igual", () => {
    const r = Yup.object({ nuevaPassword: password(), confirmar: confirmacion() });
    expect(valido(r, { nuevaPassword: "123456", confirmar: "123456" })).toBe(true);
    expect(valido(r, { nuevaPassword: "12345", confirmar: "12345" })).toBe(false);
    expect(valido(r, { nuevaPassword: "123456", confirmar: "1234567" })).toBe(false);
    expect(valido(r, { nuevaPassword: "x".repeat(256), confirmar: "x".repeat(256) })).toBe(false);
  });

  it("horario con formato HH:mm - HH:mm y fin posterior al inicio", () => {
    const r = rangoHorario("obligatorio");
    expect(valido(r, "08:00 - 08:30")).toBe(true);
    expect(valido(r, "8:00-8:30")).toBe(true);
    expect(valido(r, "08:30 - 08:00")).toBe(false);
    expect(valido(r, "25:00 - 26:00")).toBe(false);
    expect(valido(r, "mañana")).toBe(false);
  });
});
