import { BuscadorTabla } from "../../components/BuscadorTabla";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import {
  eliminarProgramacionDetalle,
  getProgramacionesDetallePaginado,
} from "../../slices/programacionDetalleSlice";

import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { Card } from "primereact/card";
import { Tag } from "primereact/tag";
import { toast } from "react-toastify";
import { SweetDelete } from "../../utils";

const headers = ["Día", "Fecha", "Doctor", "Registrados", "Acciones"];

const ListarProgramacionDetalle = () => {
  const { programacionesDetalle, total, loading } = useSelector(
    (state) => state.programacionDetalle,
  );
  const [listProgramacionesDetalle, setListProgramacionesDetalle] = useState([]);

  const [currentPage, setCurrentPage] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [globalFilter, setGlobalFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const dispatch = useDispatch();

  useEffect(() => {
    const params = {
      page: currentPage,
      size: itemsPerPage,
      ...(searchTerm?.trim() ? { search: searchTerm.trim() } : {}),
    };
    dispatch(getProgramacionesDetallePaginado(params));
  }, [dispatch, currentPage, itemsPerPage, searchTerm]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setCurrentPage(0);
      setSearchTerm(globalFilter);
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [globalFilter]);

  useEffect(() => {
    if (programacionesDetalle) {
      setListProgramacionesDetalle(programacionesDetalle);
    }
  }, [programacionesDetalle]);

  const recargarDetalle = () => {
    dispatch(
      getProgramacionesDetallePaginado({
        page: currentPage,
        size: itemsPerPage,
        ...(searchTerm?.trim() ? { search: searchTerm.trim() } : {}),
      }),
    );
  };

  const handleEliminar = (idProgramacionDetalle) => {
    if (!idProgramacionDetalle) return;
    SweetDelete(idProgramacionDetalle, async (id) => {
      try {
        await dispatch(eliminarProgramacionDetalle(id)).unwrap();
        recargarDetalle();
      } catch (error) {
        toast.error(error?.message || VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_ELIMINAR);
        return false;
      }
    });
  };

  return (
    <>
      {/* PrimeReact DataTable */}
      <Card className="shadow-sm border border-gray-200">
        {/* Barra de búsqueda */}
        <div className="mb-6 p-4 sm:p-6 bg-gradient-to-r  rounded-xl border  shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center">
            <div className="flex-1 max-w-lg">
              <BuscadorTabla
                valor={globalFilter}
                onCambio={setGlobalFilter}
                placeholder="Buscar programaciones detalle por día, doctor..."
                terminoActivo={globalFilter}
              />
            </div>
            <div className="flex gap-2">
              <Link to={"agregar-programacion-detalle"}>
                <Button
                  icon="pi pi-plus"
                  className="p-button-sm p-button-success bg-green-600 hover:bg-green-700 text-white"
                  label="Generar Programación Detalle"
                />
              </Link>
              <Button
                icon="pi pi-refresh"
                className="p-button-sm p-button-outlined"
                tooltip="Actualizar"
                aria-label="Actualizar"
                onClick={() => {
                  dispatch(
                    getProgramacionesDetallePaginado({
                      page: currentPage,
                      size: itemsPerPage,
                    }),
                  );
                }}
              />
            </div>
          </div>
        </div>

        <DataTable
          value={listProgramacionesDetalle}
          paginator
          rows={itemsPerPage}
          totalRecords={total || 0}
          lazy
          onPage={(e) => {
            setCurrentPage(e.page);
            setItemsPerPage(e.rows);
          }}
          className="p-datatable-sm"
          emptyMessage={
            globalFilter
              ? "No se encontraron resultados para la búsqueda."
              : "No hay programaciones detalle registradas"
          }
          loading={loading}
          rowsPerPageOptions={[5, 10, 25, 50]}
          first={currentPage * itemsPerPage}
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
          currentPageReportTemplate="Mostrando {first} a {last} de {totalRecords} programaciones detalle"
          globalFilter={globalFilter}
          globalFilterFields={[
            "diaSemana",
            "strFecha",
            "empleado.nombres",
            "empleado.apellidoPaterno",
            "empleado.apellidoMaterno",
          ]}
        >
          <Column
            field="diaSemana"
            header="Día"
            body={(rowData) => rowData?.diaSemana || "Sin día"}
          ></Column>
          <Column
            field="fecha"
            header="Fecha"
            body={(rowData) => {
              if (rowData?.fecha) {
                // Manejar fechas en formato YYYY-MM-DD sin problemas de zona horaria
                const fechaStr = rowData.fecha;
                if (fechaStr.includes("-")) {
                  // Si es formato YYYY-MM-DD, dividir y reorganizar
                  const partes = fechaStr.split("-");
                  if (partes.length === 3) {
                    const [año, mes, dia] = partes;
                    return `${dia}/${mes}/${año}`;
                  }
                }
                // Si no es formato esperado, usar Date normal
                const date = new Date(rowData.fecha);
                return date.toLocaleDateString("es-ES", {
                  day: "2-digit",
                  month: "2-digit",
                  year: "numeric",
                });
              }
              return "Sin fecha";
            }}
          ></Column>
          <Column
            field="doctor"
            header="Doctor"
            body={(rowData) => {
              const apellidoPaterno = rowData?.empleado?.apellidoPaterno || "";
              const apellidoMaterno = rowData?.empleado?.apellidoMaterno || "";
              const nombres = rowData?.empleado?.nombres || "";
              return `${apellidoPaterno} ${apellidoMaterno} ${nombres}`.trim() || "Sin doctor";
            }}
          ></Column>
          <Column
            field="registrados"
            header="Registrados"
            body={(rowData) => rowData?.registrados || 0}
          ></Column>
          <Column
            header="Acciones"
            body={(rowData) => (
              <div className="flex gap-2">
                {rowData?.activo === false ? (
                  <Button
                    icon="pi pi-pencil"
                    className="p-button-sm p-button-text p-button-secondary"
                    tooltip="Día pasado: no se edita"
                    tooltipOptions={{ position: "top", showOnDisabled: true }}
                    aria-label="Día pasado: no se edita"
                    disabled
                  />
                ) : (
                  <Link to={`editar-programacion-detalle/${rowData?.idProgramacionDetalle}`}>
                    <Button
                      icon="pi pi-pencil"
                      className="p-button-sm p-button-text p-button-warning"
                      tooltip="Editar"
                      tooltipOptions={{ position: "top" }}
                      aria-label="Editar"
                    />
                  </Link>
                )}
                <Button
                  icon="pi pi-trash"
                  className="p-button-sm p-button-text p-button-danger"
                  tooltip="Eliminar"
                  tooltipOptions={{ position: "top" }}
                  onClick={() => handleEliminar(rowData?.idProgramacionDetalle)}
                />
              </div>
            )}
          ></Column>
        </DataTable>
      </Card>
    </>
  );
};

export default ListarProgramacionDetalle;
