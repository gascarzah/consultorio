import { ErrorMessage, Field } from "formik";
import { FIELD_ERROR_CLASS } from "../../utils/ValidationMessages";
import { LARGO } from "../../utils/reglas";
import { CampoFecha } from "../CampoFecha";

const ESTILO_INPUT = "w-full mt-3 p-3 border rounded-xl bg-gray-50 disabled:bg-gray-100";

// type="email" hace que el navegador bloquee el envío con su propio aviso (en inglés) antes de Yup.
const TIPO_SIN_VALIDACION_NATIVA = { email: "text" };

/** Contenedor de los formularios de mantenimiento: ancho completo en celular. */
export const CLASE_FORMULARIO =
  "my-10 bg-white shadow rounded p-5 sm:p-10 flex flex-col w-full md:w-3/5 lg:w-2/5";

const Etiqueta = ({ htmlFor, label, obligatorio }) => (
  <label htmlFor={htmlFor} className="uppercase text-gray-600 block font-bold">
    {label}
    {obligatorio && <span className="text-red-500"> *</span>}
  </label>
);

/**
 * Campo de Formik con etiqueta y mensaje de error. Para un select, pase `as="select"` y las
 * opciones como hijos. `maxLength` debe coincidir con la regla de `utils/reglas.js`.
 * `accion` es un botón opcional a la derecha del input.
 */
export const Campo = ({
  name,
  label,
  obligatorio = false,
  type = "text",
  placeholder,
  className = "my-3",
  inputClassName = "",
  accion,
  children,
  ...props
}) => {
  const input = (
    <Field
      id={name}
      name={name}
      type={props.as ? undefined : TIPO_SIN_VALIDACION_NATIVA[type] || type}
      inputMode={type === "email" ? "email" : undefined}
      placeholder={props.as ? undefined : (placeholder ?? label)}
      className={`${ESTILO_INPUT} ${inputClassName}`}
      {...props}
    >
      {children}
    </Field>
  );
  return (
    <div className={className}>
      <Etiqueta htmlFor={name} label={label} obligatorio={obligatorio} />
      {accion ? (
        <div className="flex items-center gap-2">
          {input}
          {accion}
        </div>
      ) : (
        input
      )}
      <ErrorMessage name={name} component="div" className={FIELD_ERROR_CLASS} />
    </div>
  );
};

/**
 * Select de Formik a partir de una lista. `texto` es el nombre de la propiedad a mostrar o una
 * función que recibe el elemento. Con `vacio={null}` no se agrega la opción vacía.
 */
export const CampoSelect = ({ opciones, valor, texto, vacio = "Seleccione", ...props }) => (
  <Campo as="select" {...props}>
    {vacio !== null && <option value="">{vacio}</option>}
    {opciones?.map((o, i) => (
      <option key={`${o[valor]}-${i}`} value={o[valor]}>
        {typeof texto === "function" ? texto(o) : o[texto]}
      </option>
    ))}
  </Campo>
);

/** Select de empresa (solo lo ve el SUPER). */
export const CampoEmpresa = ({ empresas, ...props }) => (
  <CampoSelect
    name="idEmpresa"
    label="Empresa"
    obligatorio
    opciones={empresas}
    valor="idEmpresa"
    texto="nombre"
    vacio="Selecciona una empresa"
    {...props}
  />
);

/** Fecha dd/mm/aaaa ligada a Formik; el valor es ISO (aaaa-mm-dd). */
export const CampoFechaFormik = ({
  name,
  label,
  obligatorio = false,
  className = "my-3",
  ...props
}) => (
  <div className={className}>
    <Etiqueta htmlFor={name} label={label} obligatorio={obligatorio} />
    <Field name={name}>
      {({ field, form }) => (
        <CampoFecha
          id={name}
          value={field.value}
          onChange={(v) => {
            form.setFieldValue(name, v);
            form.setFieldTouched(name, true, false);
          }}
          className="w-full mt-3"
          inputClassName="w-full p-3 border rounded-xl bg-gray-50"
          {...props}
        />
      )}
    </Field>
    <ErrorMessage name={name} component="div" className={FIELD_ERROR_CLASS} />
  </div>
);

/** Botón de envío de los formularios de mantenimiento: "Registrar X" o "Actualizar X". */
export const BotonGuardar = ({ entidad, editando = false, enviando = false, texto, ...props }) => (
  <button
    type="submit"
    disabled={enviando}
    className="bg-sky-500 hover:bg-sky-600 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 w-full uppercase disabled:opacity-60 disabled:cursor-not-allowed"
    {...props}
  >
    {enviando ? "Procesando..." : (texto ?? `${editando ? "Actualizar" : "Registrar"} ${entidad}`)}
  </button>
);

/** Nombres y apellidos de una persona, en grilla de una columna en celular. */
export const CamposNombrePersona = ({
  apellidoMaternoObligatorio = false,
  maxLength = LARGO.NOMBRE,
}) => (
  <>
    <Campo name="nombres" label="Nombres" obligatorio maxLength={maxLength} />
    <Campo name="apellidoPaterno" label="Apellido paterno" obligatorio maxLength={maxLength} />
    <Campo
      name="apellidoMaterno"
      label="Apellido materno"
      obligatorio={apellidoMaternoObligatorio}
      maxLength={maxLength}
    />
  </>
);
