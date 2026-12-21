import { describe, expect, it } from "vitest";
import reducer, {
  getActiveSessions,
  refreshSession,
  terminateAllSessions,
  terminateSession,
} from "./sessionSlice";

const sesiones = [
  { id: 1, actual: true },
  { id: 2, actual: false },
  { id: 3, actual: false },
];

const conSesiones = () => reducer(undefined, getActiveSessions.fulfilled(sesiones, "req"));

describe("sessionSlice", () => {
  it("guarda las sesiones activas", () => {
    expect(conSesiones().activeSessions).toHaveLength(3);
  });

  it("terminar una sesión la quita de la lista", () => {
    const state = reducer(conSesiones(), terminateSession.fulfilled({ sessionId: 2 }, "req", 2));
    expect(state.activeSessions.map((s) => s.id)).toEqual([1, 3]);
  });

  it("terminar todas conserva solo la actual", () => {
    const state = reducer(conSesiones(), terminateAllSessions.fulfilled({}, "req"));
    expect(state.activeSessions.map((s) => s.id)).toEqual([1]);
  });

  it("procesando se activa al empezar y se apaga al terminar o fallar", () => {
    const inicio = reducer(undefined, refreshSession.pending("req"));
    expect(inicio.procesando).toBe(true);

    const fin = reducer(inicio, refreshSession.rejected(null, "req", undefined, { message: "x" }));
    expect(fin.procesando).toBe(false);
  });
});
