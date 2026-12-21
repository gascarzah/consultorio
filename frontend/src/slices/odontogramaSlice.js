import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import clienteAxios from "../config/axios";

const initialState = {
  guardando: false,
};

const rechazo = (error, rejectWithValue) =>
  rejectWithValue(error.response?.data || { message: error.message });

// Última versión guardada de la historia (null si aún no existe: el backend responde 204).
export const getOdontogramaActual = createAsyncThunk(
  "getOdontogramaActual",
  async (idHistoriaClinica, { rejectWithValue }) => {
    try {
      const { data } = await clienteAxios.get(`/odontogramas/historia/${idHistoriaClinica}/actual`);
      return data || null;
    } catch (error) {
      return rechazo(error, rejectWithValue);
    }
  },
);

export const getOdontogramaPorId = createAsyncThunk(
  "getOdontogramaPorId",
  async (idOdontograma, { rejectWithValue }) => {
    try {
      const { data } = await clienteAxios.get(`/odontogramas/${idOdontograma}`);
      return data;
    } catch (error) {
      return rechazo(error, rejectWithValue);
    }
  },
);

export const getOdontogramaVersiones = createAsyncThunk(
  "getOdontogramaVersiones",
  async (idHistoriaClinica, { rejectWithValue }) => {
    try {
      const { data } = await clienteAxios.get(
        `/odontogramas/historia/${idHistoriaClinica}/versiones`,
      );
      return Array.isArray(data) ? data : [];
    } catch (error) {
      return rechazo(error, rejectWithValue);
    }
  },
);

// Eventos (aplicar/quitar) de todas las versiones, del más reciente al más antiguo.
export const getOdontogramaHistorial = createAsyncThunk(
  "getOdontogramaHistorial",
  async (idHistoriaClinica, { rejectWithValue }) => {
    try {
      const { data } = await clienteAxios.get(
        `/odontogramas/historia/${idHistoriaClinica}/historial`,
      );
      return Array.isArray(data) ? data : [];
    } catch (error) {
      return rechazo(error, rejectWithValue);
    }
  },
);

export const guardarOdontograma = createAsyncThunk(
  "guardarOdontograma",
  async (values, { rejectWithValue }) => {
    try {
      const { data } = await clienteAxios.post("/odontogramas", values);
      return data;
    } catch (error) {
      return rechazo(error, rejectWithValue);
    }
  },
);

const odontogramaSlice = createSlice({
  name: "odontograma",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(guardarOdontograma.pending, (state) => {
        state.guardando = true;
      })
      .addCase(guardarOdontograma.fulfilled, (state) => {
        state.guardando = false;
      })
      .addCase(guardarOdontograma.rejected, (state) => {
        state.guardando = false;
      });
  },
});

export default odontogramaSlice.reducer;
