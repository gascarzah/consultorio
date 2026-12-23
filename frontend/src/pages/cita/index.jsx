import { BuscadorTabla } from "../../components/BuscadorTabla";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";

import { useState, useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { eliminarCita, getCitasPaginado } from "../../slices/citaSlice";
import { SweetCancelCita } from "../../utils";
import { toast } from "react-toastify";

import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { Card } from "primereact/card";
import { Tag } from "primereact/tag";

const ListarCita = () => {
  const { citas, total, loading } = useSelector((state) => state.cita);
  // El médico solo ve sus citas, así que Doctor y Especialidad serían siempre los suyos.
  const esMedico = Boolean(useSelector((state) => state.usuario.user)?.esMedico);
  const [listCitas, setListCitas] = useState([]);

  const [currentPage, setCurrentPage] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [globalFilter, setGlobalFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [isSearching, setIsSearching] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleEditar = (cita) => {
    if (cita.idCita) {
      const url = `/dashboard/listar-cita/editar-cita/${cita.idCita}`;
      navigate(url);
    } else {
      toast.error(VALIDATION_MESSAGES.ERROR.ID_CITA);
    }
  };

  const fetchCitas = useCallback(() => {
    setIsSearching(true);
    const params = {
      page: currentPage,
      size: itemsPerPage,
    };
    if (searchTerm?.trim()) {
      params.search = searchTerm.trim();
    }
    dispatch(getCitasPaginado(params));
  }, [dispatch, currentPage, itemsPerPage, searchTerm]);

  const handleEliminar = (rowData) => {
    if (!rowData?.idCita) return;
    SweetCancelCita(rowData.idCita, async (_id, motivo) => {
      try {
        await dispatch(eliminarCita({ idCita: rowData.idCita, motivo })).unwrap();
        fetchCitas();
      } catch (error) {
        toast.error(error?.message || VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_ELIMINAR);
        return false;
      }
    });
  };

  useEffect(() => {
    fetchCitas();
  }, [fetchCitas]);

  // Debounce: texto de búsqueda aplicado al backend
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setSearchTerm((globalFilter || "").trim());
      setCurrentPage(0);
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [globalFilter]);

  // Actualizar listCitas cuando cambien las citas del store
  useEffect(() => {
    if (citas) {
      setListCitas(citas);
    }
    setIsSearching(false);
  }, [citas, loading]);

  // Manejar cambio de página
  const handlePageChange = (e) => {
    setCurrentPage(e.page);
    setItemsPerPage(e.rows);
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
                placeholder="Buscar citas por cliente, doctor, especialidad..."
                terminoActivo={searchTerm}
                cargando={isSearching}
              />
            </div>
            <div className="flex gap-2">
              <Link to={"agregar-cita"}>
                <Button
                  icon="pi pi-plus"
                  className="p-button-sm p-button-success bg-green-600 hover:bg-green-700 text-white"
                  label="Agregar Cita"
                />
              </Link>
              <Button
                icon="pi pi-refresh"
                className="p-button-sm p-button-outlined"
                tooltip="Actualizar"
                aria-label="Actualizar"
                loading={loading}
                onClick={() => fetchCitas()}
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <DataTable
            value={listCitas}
            paginator
            rows={itemsPerPage}
            totalRecords={total || 0}
            lazy={true}
            onPage={handlePageChange}
            className="p-datatable-sm"
            emptyMessage={
              searchTerm
                ? `No se encontraron citas que coincidan con "${searchTerm}"`
                : "No hay citas registradas"
            }
            loading={loading}
            rowsPerPageOptions={[5, 10, 25, 50]}
            first={currentPage * itemsPerPage}
            paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
            currentPageReportTemplate={`Mostrando {first} a {last} de {totalRecords} citas${searchTerm ? ` (filtradas por "${searchTerm}")` : ""}`}
          >
            <Column
              field="dia"
              header="Día"
              body={(rowData) => rowData?.programacionDetalle?.diaSemana || "Sin día"}
            ></Column>
            <Column
              field="fecha"
              header="Fecha"
              body={(rowData) => {
                const fecha = rowData?.programacionDetalle?.fecha;
                if (!fecha) return "Sin fecha";

                // Convertir de yyyy-mm-dd a dd/mm/yyyy
                const fechaFormateada = fecha.split("-").reverse().join("/");
                return fechaFormateada;
              }}
            ></Column>
            <Column
              field="horario"
              header="Horario"
              body={(rowData) => rowData?.horario?.descripcion || "Sin horario"}
            ></Column>
            <Column
              field="cliente"
              header="Cliente"
              body={(rowData) => {
                const apellidoPaterno = rowData?.historiaClinica?.apellidoPaterno || "";
                const apellidoMaterno = rowData?.historiaClinica?.apellidoMaterno || "";
                const nombres = rowData?.historiaClinica?.nombres || "";
                return `${apellidoPaterno} ${apellidoMaterno} ${nombres}`.trim() || "Sin cliente";
              }}
            ></Column>
            {!esMedico && (
              <Column
                field="doctor"
                header="Doctor"
                body={(rowData) => {
                  const apellidoPaterno =
                    rowData?.programacionDetalle?.empleado?.apellidoPaterno || "";
                  const apellidoMaterno =
                    rowData?.programacionDetalle?.empleado?.apellidoMaterno || "";
                  const nombres = rowData?.programacionDetalle?.empleado?.nombres || "";
                  return `${apellidoPaterno} ${apellidoMaterno} ${nombres}`.trim() || "Sin doctor";
                }}
              ></Column>
            )}
            {!esMedico && (
              <Column
                field="especialidad"
                header="Especialidad"
                body={(rowData) =>
                  rowData?.programacionDetalle?.empleado?.tipoEmpleado?.nombre || "Sin especialidad"
                }
              ></Column>
            )}
            <Column
              header="Estado"
              body={(rowData) => {
                // Los huecos de la agenda nacen "atendidos" y sin paciente: están libres.
                if (!rowData?.historiaClinica) return <Tag value="Libre" severity="secondary" />;
                return rowData?.atendido ? (
                  <Tag value="Atendida" severity="success" icon="pi pi-check" />
                ) : (
                  <Tag value="Programada" severity="info" icon="pi pi-calendar" />
                );
              }}
            ></Column>
            <Column
              header="Acciones"
              body={(rowData) => {
                return (
                  <div className="flex gap-2">
                    <Button
                      icon="pi pi-pencil"
                      className="p-button-sm p-button-text p-button-warning"
                      tooltip="Editar"
                      tooltipOptions={{ position: "top" }}
                      onClick={() => handleEditar(rowData)}
                    />
                    <Button
                      icon="pi pi-trash"
                      className="p-button-sm p-button-text p-button-danger"
                      tooltip="Eliminar"
                      tooltipOptions={{ position: "top" }}
                      onClick={() => handleEliminar(rowData)}
                    />
                  </div>
                );
              }}
            ></Column>
          </DataTable>
        </div>
      </Card>
    </>
  );
};

export default ListarCita;
