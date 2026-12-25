import { resetState } from "../slices/usuarioSlice";
import { logout } from "../slices/authSlice";
import store from "../store";
import axiosClient from "./axios";

let interceptorsReady = false;

const SetupInterceptors = (navigate) => {
  if (interceptorsReady) {
    return;
  }
  interceptorsReady = true;

  axiosClient.interceptors.response.use(
    (res) => res,
    (err) => {
      if (err.response?.status === 401 || err.sesionVencida) {
        store.dispatch(logout());
        store.dispatch(resetState());
        navigate("/", { replace: true });
      }
      return Promise.reject(err);
    },
  );
};

export default SetupInterceptors;
