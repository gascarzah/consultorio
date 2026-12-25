import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("sweetalert2", () => ({ default: { fire: vi.fn() } }));

const { guardar } = await import("./useGuardar");

const thunk = (resultado, falla) => (payload) => ({ payload, resultado, falla });
const dispatch = vi.fn((accion) => ({
  unwrap: () => (accion.falla ? Promise.reject(accion.falla) : Promise.resolve(accion.resultado)),
}));
const navigate = vi.fn();
const avisar = vi.fn();
const ctx = { dispatch, navigate, avisar };

describe("guardar", () => {
  beforeEach(() => vi.clearAllMocks());

  it("registra, avisa y navega", async () => {
    const despues = vi.fn();
    const r = await guardar(ctx, {
      editando: false,
      registrar: thunk({ id: 1 }),
      modificar: thunk(null, "no debe usarse"),
      payload: { a: 1 },
      ruta: "/lista",
      despues,
    });
    expect(r).toEqual({ id: 1 });
    expect(dispatch.mock.calls[0][0].payload).toEqual({ a: 1 });
    expect(despues).toHaveBeenCalledWith({ id: 1 });
    expect(avisar).toHaveBeenCalledWith("guardo", "success");
    expect(navigate).toHaveBeenCalledWith("/lista");
  });

  it("al modificar usa el thunk de modificar y el aviso propio", async () => {
    await guardar(ctx, {
      editando: true,
      registrar: thunk(null, "no debe usarse"),
      modificar: thunk({ ok: true }),
      aviso: () => ["Hecho", "success", "detalle"],
    });
    expect(avisar).toHaveBeenCalledWith("Hecho", "success", "detalle");
    expect(navigate).not.toHaveBeenCalled();
  });

  it("si falla muestra el mensaje y no navega", async () => {
    const alFallar = vi.fn();
    const r = await guardar(ctx, {
      editando: true,
      modificar: thunk(null, { message: "El horario ya está reservado" }),
      ruta: "/lista",
      alFallar,
    });
    expect(r).toBeUndefined();
    expect(alFallar).toHaveBeenCalledWith("El horario ya está reservado");
    expect(avisar).not.toHaveBeenCalled();
    expect(navigate).not.toHaveBeenCalled();
  });

  it("sin mensaje del servidor usa el genérico", async () => {
    await guardar(ctx, { editando: false, registrar: thunk(null, {}) });
    expect(avisar).toHaveBeenCalledWith("Error", expect.stringMatching(/guardar/i));
  });
});
