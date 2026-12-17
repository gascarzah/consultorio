import { describe, expect, it } from "vitest";
import { parseHorario } from "./AgendaTimeline";

describe("parseHorario", () => {
  it("lee un rango de media hora", () => {
    expect(parseHorario("08:00 - 08:30")).toEqual({ start: 480, end: 510 });
  });

  it("completa 30 minutos si solo hay hora de inicio", () => {
    expect(parseHorario("09:15")).toEqual({ start: 555, end: 585 });
  });

  it("ignora texto sin hora", () => {
    expect(parseHorario("mañana")).toBeNull();
  });
});
