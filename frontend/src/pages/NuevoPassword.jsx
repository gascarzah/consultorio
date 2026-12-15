import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { toast } from "react-toastify";
import clienteAxios from "../config/axios";

const NuevoPassword = () => {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      toast.error("Enlace inválido.");
      return;
    }
    if (password.length < 6) {
      toast.error("Mínimo 6 caracteres.");
      return;
    }
    if (password !== confirm) {
      toast.error("Las contraseñas no coinciden.");
      return;
    }
    setLoading(true);
    try {
      const { data } = await clienteAxios.post("/auth/reset-password", {
        token,
        newPassword: password,
      });
      toast.success(data.message || "Contraseña restablecida.");
      navigate("/");
    } catch (err) {
      toast.error(
        err.response?.data?.message || "No se pudo restablecer la contraseña."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <h1 className="text-sky-600 text-5xl font-black capitalize text-center">
        Restablece tu password
      </h1>
      <form
        className="my-10 bg-white shadow rounded p-10"
        onSubmit={handleSubmit}
      >
        <div className="my-5">
          <label
            htmlFor="password"
            className="uppercase text-gray-600 block font-bold"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            placeholder="Escribe tu nuevo password"
            className="w-full mt-3 p-3 border rounded-xl bg-gray-50"
            value={password}
            onChange={(ev) => setPassword(ev.target.value)}
          />
        </div>
        <div className="my-5">
          <label
            htmlFor="confirm"
            className="uppercase text-gray-600 block font-bold"
          >
            Confirmar password
          </label>
          <input
            id="confirm"
            type="password"
            required
            minLength={6}
            placeholder="Confirma tu nuevo password"
            className="w-full mt-3 p-3 border rounded-xl bg-gray-50"
            value={confirm}
            onChange={(ev) => setConfirm(ev.target.value)}
          />
        </div>

        <input
          type="submit"
          value={loading ? "Guardando…" : "Guardar nuevo password"}
          disabled={loading}
          className="bg-sky-700 mb-5 w-full rounded py-3 text-white font-bold uppercase hover:cursor-pointer hover:bg-sky-800 transition-colors disabled:opacity-50"
        />
      </form>

      <Link
        to="/"
        className="block text-center my-5 text-slate-500 uppercase text-sm"
      >
        Inicia sesion
      </Link>
    </>
  );
};

export default NuevoPassword;
