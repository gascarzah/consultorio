import { Form, Formik } from "formik";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import * as Yup from "yup";

import { loadAuthProfile, login } from "../slices/authSlice";
import { VALIDATION_MESSAGES } from "../utils/ValidationMessages";
import { Campo } from "../components/form/Campo";
import { LARGO, email } from "../utils/reglas";

const loginSchema = Yup.object().shape({
  email: email({ obligatorio: true, max: LARGO.EMAIL_USUARIO }),
  password: Yup.string().required(VALIDATION_MESSAGES.REQUIRED.PASSWORD),
});

const Login = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();

  const handleSubmit = (values) => {
    const { password } = values;

    if (password.length < 6) {
      toast.error(VALIDATION_MESSAGES.ERROR.PASSWORD_CORTO);
      return;
    }

    dispatch(login(values))
      .unwrap()
      .then(() => dispatch(loadAuthProfile(values.email)).unwrap())
      .then(() => {
        navigate("/dashboard");
      })
      .catch((error_) => {
        const message = typeof error_ === "string" ? error_ : error_?.message;
        toast.error(message || VALIDATION_MESSAGES.ERROR.CREDENCIALES_INVALIDAS);
      });
  };

  return (
    <>
      <h1 className="text-sky-600 text-center font-black text-6xl ">Inicia Sesión</h1>

      <Formik
        initialValues={{
          email: "",
          password: "",
        }}
        onSubmit={(values, { resetForm }) => {
          handleSubmit(values, resetForm);
        }}
        validationSchema={loginSchema}
      >
        {() => (
          <Form className={"my-10 bg-white shadow rounded p-10"}>
            <Campo
              name="email"
              label="Email"
              type="email"
              className="my-5"
              autoComplete="username"
              maxLength={LARGO.EMAIL_USUARIO}
            />
            <Campo
              name="password"
              label="Password"
              type="password"
              className="my-5"
              autoComplete="current-password"
            />

            <input
              type="submit"
              value="Iniciar Sesión"
              className="bg-sky-700 mb-5 w-full rounded py-3 text-white font-bold
                uppercase hover:cursor-pointer hover:bg-sky-800 transition-colors"
            />

            <nav className="lg:flex lg:justify-between">
              <Link
                to="/olvide-password"
                className="block text-center my-5 text-slate-500 uppercase text-sm"
              >
                Olvidé mi password
              </Link>
            </nav>
          </Form>
        )}
      </Formik>
    </>
  );
};

export default Login;
