import { Form, Formik } from "formik";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import * as Yup from "yup";
import clienteAxios from "../config/axios";
import { Campo } from "../components/form/Campo";
import { confirmacion, password } from "../utils/reglas";

const nuevoPasswordSchema = Yup.object().shape({
  password: password(),
  confirm: confirmacion("password"),
});

const NuevoPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();

  const handleSubmit = async (values, { setSubmitting }) => {
    if (!token) {
      toast.error("Enlace inválido.");
      setSubmitting(false);
      return;
    }
    try {
      const { data } = await clienteAxios.post("/auth/reset-password", {
        token,
        newPassword: values.password,
      });
      toast.success(data.message || "Contraseña restablecida.");
      navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.message || "No se pudo restablecer la contraseña.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <h1 className="text-sky-600 text-5xl font-black capitalize text-center">
        Restablece tu password
      </h1>
      <Formik
        initialValues={{ password: "", confirm: "" }}
        validationSchema={nuevoPasswordSchema}
        onSubmit={handleSubmit}
      >
        {({ isSubmitting }) => (
          <Form className="my-10 bg-white shadow rounded p-5 sm:p-10">
            <Campo
              name="password"
              label="Password"
              type="password"
              obligatorio
              className="my-5"
              placeholder="Escribe tu nuevo password"
              autoComplete="new-password"
            />
            <Campo
              name="confirm"
              label="Confirmar password"
              type="password"
              obligatorio
              className="my-5"
              placeholder="Confirma tu nuevo password"
              autoComplete="new-password"
            />
            <input
              type="submit"
              value={isSubmitting ? "Guardando…" : "Guardar nuevo password"}
              disabled={isSubmitting}
              className="bg-sky-700 mb-5 w-full rounded py-3 text-white font-bold uppercase hover:cursor-pointer hover:bg-sky-800 transition-colors disabled:opacity-50"
            />
          </Form>
        )}
      </Formik>

      <Link to="/" className="block text-center my-5 text-slate-500 uppercase text-sm">
        Inicia sesion
      </Link>
    </>
  );
};

export default NuevoPassword;
