import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import clienteAxios from "../config/axios";

const OlvidePassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await clienteAxios.post("/auth/forgot-password", {
        email: email.trim(),
      });
      setDone(true);
      toast.success(
        data.message || "Si el correo existe, recibirá instrucciones."
      );
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudo enviar la solicitud."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="text-sky-600 font-black text-6xl capitalize">
        Recupera tu acceso
      </h1>

      <form
        className="my-10 bg-white shadow rounded p-10"
        onSubmit={handleSubmit}
      >
        {done ? (
          <p className="text-gray-600 text-sm">
            Si el correo está registrado, recibirá un enlace para restablecer
            su contraseña.
          </p>
        ) : (
          <>
            <div className="my-5">
              <label
                htmlFor="email"
                className="uppercase text-gray-600 block font-bold"
              >
                Email
              </label>
              <input
                id="email"
                type="email"
                required
                placeholder="Email de Registro"
                className="w-full mt-3 p-3 border rounded-xl bg-gray-50"
                value={email}
                onChange={(ev) => setEmail(ev.target.value)}
              />
            </div>

            <input
              type="submit"
              value={loading ? "Enviando…" : "Enviar instrucciones"}
              disabled={loading}
              className="bg-sky-700 mb-5 w-full rounded py-3 text-white font-bold uppercase hover:cursor-pointer hover:bg-sky-800 transition-colors disabled:opacity-50"
            />
          </>
        )}
      </form>
      <nav className="lg:flex lg:justify-between">
        <Link
          to="/"
          className="block text-center my-5 text-slate-500 uppercase text-sm"
        >
          Ya tienes una cuenta? Inicia Sesion
        </Link>
      </nav>
    </>
  );
};

export default OlvidePassword;
