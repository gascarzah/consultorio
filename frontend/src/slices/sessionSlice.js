import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import clienteAxios from "../config/axios";

const initialState = {
  activeSessions: [],
  loading: false,
  procesando: false,
  error: null,
};

const mensajeDe = (error, porDefecto) => error?.response?.data?.message || porDefecto;

/** Revoca el token en el servidor. Si falla, igual se cierra la sesión local. */
export const cerrarSesionEnServidor = async () => {
  try {
    await clienteAxios.post("/auth/logout");
  } catch {
    // el token local se borra de todas formas
  }
};

export const getActiveSessions = createAsyncThunk(
  "session/getActive",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await clienteAxios.get("/session/active");
      return data;
    } catch (error) {
      return rejectWithValue({ message: mensajeDe(error, "Error al obtener las sesiones") });
    }
  },
);

export const refreshSession = createAsyncThunk(
  "session/refresh",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await clienteAxios.post("/session/refresh");
      if (data?.access_token) {
        localStorage.setItem("token", data.access_token);
      }
      return data;
    } catch (error) {
      return rejectWithValue({ message: mensajeDe(error, "Error al refrescar la sesión") });
    }
  },
);

export const terminateSession = createAsyncThunk(
  "session/terminate",
  async (sessionId, { rejectWithValue }) => {
    try {
      await clienteAxios.delete(`/session/${sessionId}`);
      return { sessionId };
    } catch (error) {
      return rejectWithValue({ message: mensajeDe(error, "Error al terminar la sesión") });
    }
  },
);

export const terminateAllSessions = createAsyncThunk(
  "session/terminateAll",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await clienteAxios.delete("/session/terminate-all");
      return data;
    } catch (error) {
      return rejectWithValue({ message: mensajeDe(error, "Error al terminar las sesiones") });
    }
  },
);

const sessionSlice = createSlice({
  name: "session",
  initialState,
  reducers: {
    resetSessionState: () => initialState,
  },
  extraReducers: (builder) => {
    builder
      .addCase(getActiveSessions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getActiveSessions.fulfilled, (state, action) => {
        state.loading = false;
        state.activeSessions = action.payload;
      })
      .addCase(getActiveSessions.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(terminateSession.fulfilled, (state, action) => {
        state.activeSessions = state.activeSessions.filter(
          (session) => session.id !== action.payload.sessionId,
        );
      })
      .addCase(terminateAllSessions.fulfilled, (state) => {
        state.activeSessions = state.activeSessions.filter((session) => session.actual);
      })
      .addMatcher(
        (action) => /^session\/(refresh|terminate|terminateAll)\/pending$/.test(action.type),
        (state) => {
          state.procesando = true;
        },
      )
      .addMatcher(
        (action) =>
          /^session\/(refresh|terminate|terminateAll)\/(fulfilled|rejected)$/.test(action.type),
        (state) => {
          state.procesando = false;
        },
      );
  },
});

export const { resetSessionState } = sessionSlice.actions;

export default sessionSlice.reducer;
