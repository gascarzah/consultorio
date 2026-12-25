import axios from "axios";
import dayjs from "dayjs";
import { jwtDecode } from "jwt-decode";
import { toast } from "react-toastify";
import { getEmpresaFiltro, HEADER_EMPRESA } from "../utils/empresaFiltro";

const baseURL =
  import.meta.env.VITE_API_URL?.replace(/\/?$/, "/") || "http://localhost:8080/consultorio/";

const timeout = Number(import.meta.env.VITE_API_TIMEOUT) || 30000;

const clienteAxios = axios.create({
  baseURL,
  timeout,
});

clienteAxios.interceptors.request.use(
  async (request) => {
    const token = localStorage.getItem("token");

    if (!token) {
      return request;
    }

    try {
      const decodeAccessToken = jwtDecode(token);
      const accessTokenisExpired = dayjs.unix(decodeAccessToken.exp).diff(dayjs()) < 1;

      if (accessTokenisExpired) {
        localStorage.removeItem("token");
        return Promise.reject(Object.assign(new Error("Token expired"), { sesionVencida: true }));
      }

      request.headers.Authorization = `Bearer ${token}`;
      const empresaFiltro = getEmpresaFiltro();
      if (empresaFiltro && !request.sinFiltroEmpresa) {
        request.headers[HEADER_EMPRESA] = empresaFiltro;
      }
    } catch {
      localStorage.removeItem("token");
      return Promise.reject(Object.assign(new Error("Invalid token"), { sesionVencida: true }));
    }

    return request;
  },
  (error) => {
    console.error("interceptors.request.error: ", error);
    return Promise.reject(error);
  },
);

export const TOAST_ID_403 = "aviso-403";

/** El dictado (/voz) ya muestra su propio mensaje de 403 en vozApi.js. */
const esRutaVoz = (url = "") => /(?:^|\/)voz(?:[/?]|$)/.test(String(url));

/** POST/PUT/DELETE ya muestran su propio toast con el message del backend en cada página. */
const esLectura = (config) => String(config?.method || "get").toLowerCase() === "get";

const MENSAJE_403 = "No tiene permisos para ver esta sección.";

clienteAxios.interceptors.response.use(
  (response) => response,
  (error) => {
    const config = error?.config || {};
    if (
      error?.response?.status === 403 &&
      esLectura(config) &&
      !config.omitirAviso403 &&
      !esRutaVoz(config.url)
    ) {
      toast.error(MENSAJE_403, { toastId: TOAST_ID_403 });
    }
    return Promise.reject(error);
  },
);

export default clienteAxios;
