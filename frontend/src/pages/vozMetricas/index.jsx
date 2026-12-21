import { useCallback, useEffect, useState } from "react";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import { Button } from "primereact/button";
import { Card } from "primereact/card";
import { Column } from "primereact/column";
import { DataTable } from "primereact/datatable";

import { descargarMetricasVoz, obtenerMetricasVoz } from "../../utils/vozApi";

const FORMATO = "YYYY-MM-DD";

const segundos = (v) => (v == null ? "—" : `${Number(v).toFixed(1)} s`);
const porcentaje = (v) => (v == null ? "—" : `${Math.round(Number(v) * 100)} %`);
const minutos = (v) => (v == null ? "—" : `${(Number(v) / 60).toFixed(1)} min`);

const mensajeError = (e, porDefecto) =>
  e?.response?.status === 403
    ? "No tiene permisos para ver las métricas del dictado."
    : e?.response?.data?.message || porDefecto;

const Indicador = ({ titulo, valor, detalle }) => (
  <div className="p-4 rounded-xl border border-gray-200 bg-white shadow-sm">
    <p className="text-xs uppercase tracking-wide text-gray-500">{titulo}</p>
    <p className="text-2xl font-semibold text-gray-800 mt-1">{valor}</p>
    {detalle && <p className="text-xs text-gray-400 mt-1">{detalle}</p>}
  </div>
);

/** Métricas de uso del dictado por voz (HU045): por profesional y por día, con exportación a CSV. */
const VozMetricas = () => {
  const [desde, setDesde] = useState(dayjs().subtract(29, "day").format(FORMATO));
  const [hasta, setHasta] = useState(dayjs().format(FORMATO));
  const [datos, setDatos] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [exportando, setExportando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      setDatos(await obtenerMetricasVoz({ desde, hasta }));
    } catch (e) {
      toast.error(mensajeError(e, "No se pudieron cargar las métricas del dictado."));
    } finally {
      setCargando(false);
    }
  }, [desde, hasta]);

  useEffect(() => {
    cargar();
    // Solo al abrir la página; luego se recarga con "Consultar".
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const exportar = async () => {
    setExportando(true);
    try {
      await descargarMetricasVoz({ desde, hasta });
    } catch (e) {
      toast.error(mensajeError(e, "No se pudo exportar el reporte."));
    } finally {
      setExportando(false);
    }
  };

  const resumen = datos?.resumen;

  return (
    <Card className="shadow-sm border border-gray-200">
      <div className="mb-6 p-6 rounded-xl border shadow-sm">
        <div className="flex flex-wrap items-end gap-4">
          <div>
            <label
              htmlFor="metricas-desde"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Desde
            </label>
            <input
              id="metricas-desde"
              type="date"
              value={desde}
              max={hasta}
              onChange={(e) => setDesde(e.target.value)}
              className="p-inputtext p-component"
            />
          </div>
          <div>
            <label
              htmlFor="metricas-hasta"
              className="block text-sm font-medium text-gray-700 mb-1"
            >
              Hasta
            </label>
            <input
              id="metricas-hasta"
              type="date"
              value={hasta}
              min={desde}
              onChange={(e) => setHasta(e.target.value)}
              className="p-inputtext p-component"
            />
          </div>
          <div className="flex gap-2">
            <Button
              label="Consultar"
              icon="pi pi-search"
              className="p-button-sm"
              onClick={cargar}
              loading={cargando}
              disabled={!desde || !hasta}
            />
            <Button
              label="Exportar CSV"
              icon="pi pi-download"
              className="p-button-sm p-button-outlined"
              onClick={exportar}
              loading={exportando}
              disabled={!desde || !hasta}
            />
          </div>
        </div>
        <p className="text-xs text-gray-400 mt-3">
          Solo dictados transcritos con el motor local (Whisper). No se guarda audio ni texto
          dictado.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <Indicador titulo="Dictados" valor={resumen?.dictados ?? 0} />
        <Indicador titulo="Audio dictado" valor={minutos(resumen?.duracionAudioTotalSeg)} />
        <Indicador
          titulo="Tiempo de transcripción"
          valor={segundos(resumen?.tiempoProcesoMedioSeg)}
          detalle="promedio por dictado (solo Whisper)"
        />
        <Indicador
          titulo="Tiempo total"
          valor={segundos(resumen?.tiempoTotalMedioSeg)}
          detalle="promedio desde detener hasta ver el texto"
        />
        <Indicador titulo="Confianza media" valor={porcentaje(resumen?.confianzaMedia)} />
        <Indicador
          titulo="Corrección manual"
          valor={porcentaje(resumen?.tasaCorreccion)}
          detalle={`caracteres editados / dictados, en ${resumen?.dictadosConCorreccion ?? 0} dictados medidos`}
        />
      </div>

      <h3 className="text-base font-semibold text-gray-700 mb-2">Por profesional</h3>
      <DataTable
        value={datos?.porProfesional ?? []}
        loading={cargando}
        className="p-datatable-sm mb-6"
        emptyMessage="No hay dictados en el período"
        dataKey="profesional"
      >
        <Column field="profesional" header="Profesional" />
        <Column field="especialidad" header="Especialidad" body={(r) => r.especialidad || "—"} />
        <Column field="dictados" header="Dictados" />
        <Column header="Audio total" body={(r) => minutos(r.duracionAudioTotalSeg)} />
        <Column header="Audio medio" body={(r) => segundos(r.duracionAudioMediaSeg)} />
        <Column header="Transcripción media" body={(r) => segundos(r.tiempoProcesoMedioSeg)} />
        <Column header="Tiempo total medio" body={(r) => segundos(r.tiempoTotalMedioSeg)} />
        <Column header="Confianza" body={(r) => porcentaje(r.confianzaMedia)} />
        <Column field="caracteresTotal" header="Caracteres" />
        <Column header="Corrección" body={(r) => porcentaje(r.tasaCorreccion)} />
      </DataTable>

      <h3 className="text-base font-semibold text-gray-700 mb-2">Por día</h3>
      <DataTable
        value={datos?.porDia ?? []}
        loading={cargando}
        className="p-datatable-sm"
        emptyMessage="No hay dictados en el período"
        dataKey="fecha"
      >
        <Column header="Fecha" body={(r) => dayjs(r.fecha).format("DD/MM/YYYY")} />
        <Column field="dictados" header="Dictados" />
        <Column header="Transcripción media" body={(r) => segundos(r.tiempoProcesoMedioSeg)} />
        <Column header="Confianza" body={(r) => porcentaje(r.confianzaMedia)} />
      </DataTable>
    </Card>
  );
};

export default VozMetricas;
