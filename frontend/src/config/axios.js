import axios from 'axios';
import dayjs from "dayjs";
import { jwtDecode } from "jwt-decode";

const baseURL =
  import.meta.env.VITE_API_URL?.replace(/\/?$/, "/") ||
  "http://localhost:8080/consultorio/";

const timeout = Number(import.meta.env.VITE_API_TIMEOUT) || 30000;

const clienteAxios = axios.create({
  baseURL,
  timeout,
});

clienteAxios.interceptors.request.use(async (request) => {
  const token = localStorage.getItem("token");

  if (!token) {
    return request;
  }

  try {
    const decodeAccessToken = jwtDecode(token);
    const accessTokenisExpired =
      dayjs.unix(decodeAccessToken.exp).diff(dayjs()) < 1;

    if (accessTokenisExpired) {
      localStorage.removeItem("token");
      return Promise.reject(new Error("Token expired"));
    }

    request.headers.Authorization = `Bearer ${token}`;
  } catch {
    localStorage.removeItem("token");
    return Promise.reject(new Error("Invalid token"));
  }

  return request;
}, (error) => {
  console.error('interceptors.request.error: ', error);
  return Promise.reject(error);
})


export default clienteAxios;