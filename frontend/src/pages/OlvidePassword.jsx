import { useState } from "react";
import { Form, Formik } from "formik";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import * as Yup from "yup";
import clienteAxios from "../config/axios";
import { Campo } from "../components/form/Campo";
import { LARGO, email } from "../utils/reglas";

const olvidePasswordSchema = Yup.object().shape({
  email: email({ obligatorio: true, max: LARGO.EMAIL_USUARIO }),
});

const OlvidePassword = () => {
  const [done, setDone] = useState(false);

  const handleSubmit = async (values, { setSubmitting }) => {
    try {
      const { data } = await clienteAxios.post("/auth/forgot-password", {
        email: values.email.trim(),
      });
      setDone(true);
      toast.success(data.message || "Si el correo existe, recibirá instrucciones.");
    } catch (err) {
      toast.error(err.response?.data?.message || "No se pudo enviar la solicitud.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <h1 className="text-sky-600 font-black text-6xl capitalize">Recupera tu acceso</h1>

      {done ? (
        <div className="my-10 bg-white shadow rounded p-5 sm:p-10">
          <p className="text-gray-600 text-sm">
            Si el correo está registrado, recibirá un enlace para restablecer su contraseña.
          </p>
        </div>
      ) : (
        <Formik
          initialValues={{ email: "" }}
          validationSchema={olvidePasswordSchema}
          onSubmit={handleSubmit}
        >
          {({ isSubmitting }) => (
            <Form className="my-10 bg-white shadow rounded p-5 sm:p-10">
              <Campo
                name="email"
                label="Email"
                type="email"
                obligatorio
                className="my-5"
                placeholder="Email de Registro"
                autoComplete="email"
                maxLength={LARGO.EMAIL_USUARIO}
              />
              <input
                type="submit"
                value={isSubmitting ? "Enviando…" : "Enviar instrucciones"}
                disabled={isSubmitting}
                className="bg-sky-700 mb-5 w-full rounded py-3 text-white font-bold uppercase hover:cursor-pointer hover:bg-sky-800 transition-colors disabled:opacity-50"
              />
            </Form>
          )}
        </Formik>
      )}
      <nav className="lg:flex lg:justify-between">
        <Link to="/" className="block text-center my-5 text-slate-500 uppercase text-sm">
          Ya tienes una cuenta? Inicia Sesion
        </Link>
      </nav>
    </>
  );
};

export default OlvidePassword;
