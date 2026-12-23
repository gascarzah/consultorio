import { useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { VALIDATION_MESSAGES } from "../utils/ValidationMessages";
import { SweetCrud } from "../utils";
import { formatoFechaHora } from "../utils/fecha";
import { logout } from "../slices/authSlice";
import {
  cerrarSesionEnServidor,
  getActiveSessions,
  refreshSession,
  terminateAllSessions,
  terminateSession,
} from "../slices/sessionSlice";

const parseDate = (value) => {
  if (value == null) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const formatFecha = (value) => formatoFechaHora(parseDate(value)) || "-";

const formatTimeAgo = (value) => {
  const d = parseDate(value);
  if (!d) return "-";
  const minutes = Math.max(0, Math.floor((Date.now() - d.getTime()) / 60000));
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (days > 0) return `hace ${days} día${days > 1 ? "s" : ""}`;
  if (hours > 0) return `hace ${hours} hora${hours > 1 ? "s" : ""}`;
  if (minutes > 0) return `hace ${minutes} minuto${minutes > 1 ? "s" : ""}`;
  return "ahora mismo";
};

const Dato = ({ etiqueta, valor }) => (
  <div className="flex items-center justify-between gap-4">
    <span className="text-sm font-medium text-gray-600">{etiqueta}</span>
    <span className="text-sm text-gray-900 text-right">{valor}</span>
  </div>
);

const PersistenciaSesion = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { activeSessions, loading, procesando } = useSelector((state) => state.session);

  const actual = activeSessions.find((s) => s.actual);
  const otras = activeSessions.filter((s) => !s.actual);

  useEffect(() => {
    dispatch(getActiveSessions());
  }, [dispatch]);

  const handleRefreshSession = () => {
    dispatch(refreshSession())
      .unwrap()
      .then(() => {
        toast.success(VALIDATION_MESSAGES.SUCCESS.SESION_REFRESCADA);
        dispatch(getActiveSessions());
      })
      .catch((error) => {
        toast.error(error.message || VALIDATION_MESSAGES.ERROR.ERROR_REFRESCAR_SESION);
      });
  };

  const handleTerminateSession = (sessionId) => {
    dispatch(terminateSession(sessionId))
      .unwrap()
      .then(() => {
        toast.success(VALIDATION_MESSAGES.SUCCESS.SESION_TERMINADA);
      })
      .catch((error) => {
        toast.error(error.message || VALIDATION_MESSAGES.ERROR.ERROR_TERMINAR_SESION);
      });
  };

  const handleTerminateAllSessions = () => {
    dispatch(terminateAllSessions())
      .unwrap()
      .then(() => {
        SweetCrud("Sesiones terminadas", "Se cerraron todas las sesiones excepto la actual");
      })
      .catch((error) => {
        toast.error(error.message || VALIDATION_MESSAGES.ERROR.ERROR_TERMINAR_SESIONES);
      });
  };

  const handleCerrarSesion = async () => {
    await cerrarSesionEnServidor();
    dispatch(logout());
    navigate("/");
  };

  if (loading && activeSessions.length === 0) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-sky-500" />
      </div>
    );
  }

  return (
    <div className="w-full">
      <p className="text-sm text-gray-600 mb-6">
        Revisa dónde tienes la sesión abierta y cierra las que no reconozcas
      </p>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Sesión actual</h2>

          {actual ? (
            <div className="space-y-4">
              <Dato etiqueta="Dispositivo:" valor={actual.dispositivo || "Desconocido"} />
              <Dato etiqueta="IP:" valor={actual.ip || "N/D"} />
              <Dato etiqueta="Inicio de sesión:" valor={formatFecha(actual.inicio)} />
              <Dato etiqueta="Última actividad:" valor={formatTimeAgo(actual.ultimaActividad)} />
              <Dato etiqueta="Vence:" valor={formatFecha(actual.expiraEn)} />
            </div>
          ) : (
            <p className="text-sm text-gray-500">
              Esta sesión se abrió antes de activar el control de sesiones. Cierra sesión y vuelve a
              entrar para verla aquí.
            </p>
          )}

          <div className="mt-6 pt-4 border-t border-gray-200">
            <button
              onClick={handleRefreshSession}
              disabled={procesando || !actual}
              className="w-full bg-sky-600 text-white py-2 px-4 rounded-lg font-medium hover:bg-sky-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {procesando ? "Procesando..." : "Renovar sesión"}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Otras sesiones abiertas</h2>
            <button
              onClick={handleTerminateAllSessions}
              disabled={procesando || otras.length === 0}
              className="text-xs bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cerrar las demás
            </button>
          </div>

          <div className="space-y-3">
            {otras.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-4">
                No hay otras sesiones abiertas
              </p>
            ) : (
              otras.map((session) => (
                <div key={session.id} className="border border-gray-200 rounded-lg p-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-gray-900">
                      {session.dispositivo || "Dispositivo desconocido"}
                    </span>
                    <button
                      onClick={() => handleTerminateSession(session.id)}
                      disabled={procesando}
                      className="text-xs bg-red-600 text-white px-2 py-1 rounded hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Terminar
                    </button>
                  </div>
                  <div className="text-xs text-gray-600">
                    IP {session.ip || "N/D"} · Última actividad:{" "}
                    {formatTimeAgo(session.ultimaActividad)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 flex justify-center space-x-4">
        <button
          onClick={() => navigate("/dashboard")}
          className="bg-gray-500 text-white px-6 py-2 rounded-lg font-medium hover:bg-gray-600 transition-colors"
        >
          Volver al Dashboard
        </button>

        <button
          onClick={handleCerrarSesion}
          className="bg-red-600 text-white px-6 py-2 rounded-lg font-medium hover:bg-red-700 transition-colors"
        >
          Cerrar Sesión
        </button>
      </div>
    </div>
  );
};

export default PersistenciaSesion;
