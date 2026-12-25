import { useCallback } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { SWEET_GUARDO, SWEET_MODIFICO, SWEET_SUCESS, SweetCrud } from "../utils";
import { VALIDATION_MESSAGES } from "../utils/ValidationMessages";

export const mensajeDeError = (error, editando) =>
  (typeof error === "string" ? error : error?.message) ||
  (editando
    ? VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_MODIFICAR
    : VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_GUARDAR);

/**
 * Registra o modifica con un thunk de Redux, avisa con SweetAlert y vuelve a `ruta`.
 *
 * - `despues(resultado)`: acciones extra tras guardar (p. ej. `resetState`).
 * - `aviso(resultado)`: argumentos de `SweetCrud` para reemplazar el aviso de éxito.
 * - `alFallar(mensaje)`: reemplaza el aviso de error.
 *
 * Devuelve el resultado del thunk, o `undefined` si falló.
 */
export const guardar = async (
  { dispatch, navigate, avisar = SweetCrud },
  { editando, registrar, modificar, payload, ruta, despues, aviso, alFallar },
) => {
  try {
    const resultado = await dispatch((editando ? modificar : registrar)(payload)).unwrap();
    despues?.(resultado);
    avisar(...(aviso?.(resultado) ?? [editando ? SWEET_MODIFICO : SWEET_GUARDO, SWEET_SUCESS]));
    if (ruta) navigate(ruta);
    return resultado;
  } catch (error) {
    const mensaje = mensajeDeError(error, editando);
    if (alFallar) alFallar(mensaje);
    else avisar(VALIDATION_MESSAGES.ERROR.TITULO, mensaje);
    return undefined;
  }
};

export const useGuardar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  return useCallback((opciones) => guardar({ dispatch, navigate }, opciones), [dispatch, navigate]);
};
