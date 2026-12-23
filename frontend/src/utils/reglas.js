import * as Yup from "yup";
import { VALIDATION_MESSAGES } from "./ValidationMessages";

// Reglas Yup compartidas. Los largos máximos coinciden con las columnas de la base.
export const LARGO = {
  NOMBRE: 150,
  NOMBRE_CORTO: 100,
  DIRECCION: 255,
  EMAIL: 150,
  EMAIL_USUARIO: 255,
  TELEFONO: 30,
  DOCUMENTO: 20,
  TEXTO_CLINICO: 4000,
  TEXTO_CONSULTA: 4000,
  INFORME: 8000,
};

const SOLO_LETRAS = /^[\p{L}\s'.-]+$/u;
const TELEFONO = /^[0-9+\-\s()]{6,20}$/;

const maximo = (n) => VALIDATION_MESSAGES.FORMAT.MAXIMO.replace("{n}", n);

/** Texto opcional, sin espacios sobrantes y con largo máximo. */
export const texto = (max = LARGO.NOMBRE) => Yup.string().trim().max(max, maximo(max));

/** Texto obligatorio: "   " cuenta como vacío. */
export const textoObligatorio = (mensaje, max = LARGO.NOMBRE) => texto(max).required(mensaje);

/** Nombres o apellidos: solo letras, espacios, apóstrofo, punto y guion. */
export const nombrePersona = (mensaje, { obligatorio = true } = {}) => {
  const base = texto(LARGO.NOMBRE).matches(SOLO_LETRAS, {
    message: VALIDATION_MESSAGES.FORMAT.SOLO_LETRAS,
    excludeEmptyString: true,
  });
  return obligatorio ? base.required(mensaje) : base;
};

export const dni = () =>
  Yup.string()
    .trim()
    .required(VALIDATION_MESSAGES.REQUIRED.DNI)
    .matches(/^[0-9]+$/, VALIDATION_MESSAGES.FORMAT.DNI_NUMBERS)
    .length(8, VALIDATION_MESSAGES.FORMAT.DNI_LENGTH);

/** DNI de 8 dígitos; otros documentos entre 5 y 20 caracteres alfanuméricos. */
export const documentoSegunTipo = (campoTipo = "tipoDocumento") =>
  Yup.string()
    .trim()
    .required(VALIDATION_MESSAGES.REQUIRED.DNI)
    .when(campoTipo, {
      is: "DNI",
      then: () => dni(),
      otherwise: (schema) =>
        schema
          .matches(/^[A-Za-z0-9-]{5,20}$/, VALIDATION_MESSAGES.FORMAT.DOCUMENTO_INVALIDO)
          .max(LARGO.DOCUMENTO, VALIDATION_MESSAGES.FORMAT.DOCUMENTO_INVALIDO),
    });

export const telefono = ({ obligatorio = false } = {}) => {
  const base = Yup.string().trim().matches(TELEFONO, {
    message: VALIDATION_MESSAGES.FORMAT.CELULAR_INVALIDO,
    excludeEmptyString: true,
  });
  return obligatorio ? base.required(VALIDATION_MESSAGES.REQUIRED.CELULAR) : base;
};

export const email = ({ obligatorio = false, max = LARGO.EMAIL } = {}) => {
  const base = Yup.string()
    .trim()
    .email(VALIDATION_MESSAGES.FORMAT.EMAIL_INVALID)
    .max(max, maximo(max));
  return obligatorio ? base.required(VALIDATION_MESSAGES.REQUIRED.EMAIL) : base;
};

const RANGO_HORA = /^\s*(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})\s*$/;

/** Misma regla que HorarioServiceImpl.rangoMinutos: "HH:mm - HH:mm", fin posterior al inicio. */
export const rangoHorario = (mensaje) =>
  Yup.string()
    .trim()
    .required(mensaje)
    .test("rango-horario", VALIDATION_MESSAGES.FORMAT.HORARIO_FORMATO, (valor) => {
      const m = RANGO_HORA.exec(valor || "");
      if (!m) return false;
      const [h1, m1, h2, m2] = m.slice(1).map(Number);
      if (h1 > 23 || h2 > 24 || m1 > 59 || m2 > 59 || (h2 === 24 && m2 > 0)) return false;
      return h2 * 60 + m2 > h1 * 60 + m1;
    });

/** Misma regla que el backend (CambiarPasswordRequest, PasswordResetServiceImpl): 6 a 255. */
export const password = (mensaje = VALIDATION_MESSAGES.REQUIRED.PASSWORD_NUEVA) =>
  Yup.string()
    .required(mensaje)
    .min(6, VALIDATION_MESSAGES.FORMAT.PASSWORD_NUEVA_MIN)
    .max(255, maximo(255));

export const confirmacion = (campo = "nuevaPassword") =>
  Yup.string()
    .required(VALIDATION_MESSAGES.REQUIRED.PASSWORD_CONFIRMACION)
    .oneOf([Yup.ref(campo)], VALIDATION_MESSAGES.PASSWORD.DEBEN_COINCIDIR);

/** Selects: el valor llega como texto ("" = sin elegir). */
export const seleccion = (mensaje) => Yup.string().required(mensaje);

export const orden = () =>
  Yup.number()
    .typeError(VALIDATION_MESSAGES.FORMAT.ORDEN_NUMERICO)
    .integer(VALIDATION_MESSAGES.FORMAT.ORDEN_ENTERO)
    .min(0, VALIDATION_MESSAGES.FORMAT.ORDEN_ENTERO)
    .required(VALIDATION_MESSAGES.REQUIRED.ORDEN);
