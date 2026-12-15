import { useState } from "react";
import { toast } from "react-toastify";
import dayjs from "dayjs";
import { downloadConsultaInformeDocx } from "../utils/downloadConsultaInformeDocx";

/**
 * Detalle de una atención del historial.
 * Acepta campos sueltos o un objeto cita con motivo/diagnostico/informe.
 */
export const AtencionDetalleModal = ({
  motivo,
  diagnostico,
  informe,
  fecha,
  paciente,
  documento,
  medico,
  onClose,
}) => {
  const [downloading, setDownloading] = useState(false);

  const motivoText = motivo || "";
  const diagnosticoText = diagnostico || "";
  const informeText = typeof informe === "string" ? informe : informe?.observaciones || "";

  const handleDownload = async () => {
    if (!informeText?.trim() && !motivoText?.trim() && !diagnosticoText?.trim()) {
      toast.warn("No hay contenido para descargar");
      return;
    }
    setDownloading(true);
    try {
      await downloadConsultaInformeDocx({
        paciente: paciente || "Paciente",
        documento: documento || "",
        fecha: fecha ? dayjs(fecha).format("YYYY-MM-DD") : dayjs().format("YYYY-MM-DD"),
        medico: medico || "",
        motivo: motivoText,
        diagnostico: diagnosticoText,
        informe: informeText,
      });
      toast.success("Informe Word descargado");
    } catch (error) {
      toast.error(error?.message || "No se pudo generar el Word");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="md:flex gap-10 min-w-[320px] max-w-xl">
      <div className="space-y-4 w-full">
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-2xl font-bold text-sky-700">Detalle de atención</h1>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="text-sm text-gray-500 hover:text-gray-800"
            >
              Cerrar
            </button>
          )}
        </div>

        {fecha && (
          <p className="text-sm text-gray-600">
            <strong>Fecha:</strong> {dayjs(fecha).format("DD/MM/YYYY")}
          </p>
        )}

        <div>
          <h2 className="text-sm font-semibold uppercase text-gray-500">Motivo</h2>
          <p className="mt-1 whitespace-pre-wrap text-gray-800">
            {motivoText || "Sin registro"}
          </p>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase text-gray-500">Diagnóstico</h2>
          <p className="mt-1 whitespace-pre-wrap text-gray-800">
            {diagnosticoText || "Sin registro"}
          </p>
        </div>

        <div>
          <h2 className="text-sm font-semibold uppercase text-gray-500">Informe</h2>
          <p className="mt-1 whitespace-pre-wrap text-gray-800">
            {informeText || "Sin registro"}
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownload}
          disabled={downloading}
          className="w-full px-4 py-2 rounded-md font-medium bg-emerald-600 text-white hover:bg-emerald-700 transition-colors disabled:opacity-50"
        >
          {downloading ? "Generando Word..." : "Descargar Word"}
        </button>
      </div>
    </div>
  );
};
