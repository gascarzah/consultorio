import { useState } from "react";
import { Formik, Form } from "formik";
import * as Yup from "yup";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { SWEET_SUCESS, SweetCrud } from "../utils";
import { cambiarPassword, getUsuario } from "../slices/usuarioSlice";
import { VALIDATION_MESSAGES } from "../utils/ValidationMessages";
import { Campo } from "../components/form/Campo";
import { confirmacion, password } from "../utils/reglas";

const cambiarPasswordSchema = Yup.object().shape({
  passwordActual: Yup.string().required(VALIDATION_MESSAGES.REQUIRED.PASSWORD_ACTUAL),
  nuevaPassword: password().notOneOf(
    [Yup.ref("passwordActual")],
    VALIDATION_MESSAGES.PASSWORD.NO_IGUAL_ACTUAL,
  ),
  confirmarPassword: confirmacion("nuevaPassword"),
});

function CambiarPasswordInner({ isSubmitting, navigate }) {
  return (
    <Form className="space-y-6">
      <Campo
        name="passwordActual"
        label="Contraseña actual"
        type="password"
        obligatorio
        className=""
        placeholder="••••••••"
        autoComplete="current-password"
      />
      <div>
        <Campo
          name="nuevaPassword"
          label="Nueva contraseña"
          type="password"
          obligatorio
          className=""
          placeholder="••••••••"
          autoComplete="new-password"
        />
        <p className="text-gray-500 text-xs mt-1">Mínimo 6 caracteres</p>
      </div>
      <Campo
        name="confirmarPassword"
        label="Confirmar nueva contraseña"
        type="password"
        obligatorio
        className=""
        placeholder="••••••••"
        autoComplete="new-password"
      />

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="text-blue-800 font-semibold text-sm mb-2">Políticas de Seguridad:</h3>
        <ul className="text-blue-700 text-xs space-y-1">
          <li>• Mínimo 6 caracteres</li>
          <li>• No puede ser igual a la contraseña actual</li>
          <li>• Se invalidarán sesiones en otros dispositivos</li>
        </ul>
      </div>

      <div className="flex gap-4">
        <button
          type="button"
          onClick={() => navigate("/dashboard")}
          className="flex-1 bg-gray-500 text-white py-3 px-4 rounded-lg font-bold uppercase hover:bg-gray-600 transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="flex-1 bg-sky-600 text-white py-3 px-4 rounded-lg font-bold uppercase hover:bg-sky-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? "Cambiando..." : "Cambiar Contraseña"}
        </button>
      </div>
    </Form>
  );
}

const CambiarPassword = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { email } = useSelector((state) => state.auth);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (values, { resetForm }) => {
    setIsSubmitting(true);
    try {
      await dispatch(
        cambiarPassword({
          email,
          passwordActual: values.passwordActual,
          nuevaPassword: values.nuevaPassword,
        }),
      ).unwrap();
      SweetCrud("Contraseña actualizada", SWEET_SUCESS);
      resetForm();
      dispatch(getUsuario(email));
      navigate("/dashboard");
    } catch (error) {
      toast.error(error?.message || VALIDATION_MESSAGES.ERROR.ERROR_CAMBIAR_PASSWORD);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex justify-center">
      <div className="bg-white shadow-sm border border-gray-200 rounded-lg p-6 md:p-8 w-full max-w-md">
        <Formik
          initialValues={{
            passwordActual: "",
            nuevaPassword: "",
            confirmarPassword: "",
          }}
          validationSchema={cambiarPasswordSchema}
          onSubmit={handleSubmit}
        >
          {(formikProps) => (
            <CambiarPasswordInner
              {...formikProps}
              isSubmitting={isSubmitting}
              navigate={navigate}
            />
          )}
        </Formik>
      </div>
    </div>
  );
};

export default CambiarPassword;
