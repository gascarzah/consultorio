import { describe, expect, it } from "vitest";
import { nombreMedicoDeCita } from "./downloadConsultaInformeDocx";

describe("nombreMedicoDeCita", () => {
  it("lee el médico de programacionDetalle.empleado, como lo manda el backend", () => {
    const cita = {
      programacionDetalle: {
        empleado: { nombres: "Ana", apellidoPaterno: "Ruiz", apellidoMaterno: "Soto" },
      },
    };
    expect(nombreMedicoDeCita(cita)).toBe("Ana Ruiz Soto");
  });

  it("devuelve vacío si la cita no trae médico", () => {
    expect(nombreMedicoDeCita({ programacionDetalle: {} })).toBe("");
    expect(nombreMedicoDeCita(null)).toBe("");
  });
});
