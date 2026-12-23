import { BuscadorTabla } from "../../components/BuscadorTabla";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { useState } from "react";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Outlet } from "react-router-dom";
import { eliminarTipoEmpleado, getTipoEmpleadosPaginado } from "../../slices/tipoEmpleadoSlice";
import { SweetDelete } from "../../utils";

import { Pagination } from "../../components/Pagination";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { Card } from "primereact/card";
import { Tag } from "primereact/tag";
import { toast } from "react-toastify";

const customStyles = {
  content: {
    top: "50%",
    left: "50%",
    right: "auto",
    bottom: "auto",
    transform: "translate(-50%, -50%)",
  },
};
// Modal.setAppElement("#root");
const ListarTipoEmpleado = () => {
  const { tipoEmpleados, total, loading } = useSelector((state) => state.tipoEmpleado);
  const [listTipoEmpleados, setListTipoEmpleados] = useState([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [currentPage, setCurrentPage] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [disabledPrev, setDisabledPrev] = useState(false);
  const [disabledNext, setDisabledNext] = useState(false);
  const [modal, setModal] = useState(false);

  const dispatch = useDispatch();

  useEffect(() => {
    const params = {
      page: currentPage,
      size: itemsPerPage,
      ...(searchTerm?.trim() ? { search: searchTerm.trim() } : {}),
    };
    dispatch(getTipoEmpleadosPaginado(params));
  }, [dispatch, currentPage, itemsPerPage, searchTerm]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setCurrentPage(0);
      setSearchTerm(globalFilter);
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [globalFilter]);

  useEffect(() => {
    if (tipoEmpleados) {
      setListTipoEmpleados(tipoEmpleados);
    }
  }, [tipoEmpleados]);

  const recargarTipoEmpleados = () => {
    dispatch(
      getTipoEmpleadosPaginado({
        page: currentPage,
        size: itemsPerPage,
        ...(searchTerm?.trim() ? { search: searchTerm.trim() } : {}),
      }),
    );
  };

  const handleEliminar = (idTipoEmpleado) => {
    if (!idTipoEmpleado) return;
    SweetDelete(idTipoEmpleado, async (id) => {
      try {
        await dispatch(eliminarTipoEmpleado(id)).unwrap();
        recargarTipoEmpleados();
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
                placeholder="Buscar tipos de empleado por descripción..."
                terminoActivo={globalFilter}
              />
            </div>
            <div className="flex gap-2">
              <Link to={"agregar-tipo-empleado"}>
                <Button
                  icon="pi pi-plus"
                  className="p-button-sm p-button-success bg-green-600 hover:bg-green-700 text-white"
                  label="Agregar Tipo de Empleado"
                />
              </Link>
              <Button
                icon="pi pi-refresh"
                className="p-button-sm p-button-outlined"
                tooltip="Actualizar"
                aria-label="Actualizar"
                onClick={() => {
                  dispatch(
                    getTipoEmpleadosPaginado({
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
          value={listTipoEmpleados}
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
              : "No hay tipos de empleado registrados"
          }
          loading={loading}
          rowsPerPageOptions={[5, 10, 25, 50]}
          first={currentPage * itemsPerPage}
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
          currentPageReportTemplate="Mostrando {first} a {last} de {totalRecords} tipos de empleado"
          globalFilter={globalFilter}
          globalFilterFields={["idTipoEmpleado", "nombre", "descripcion"]}
        >
          <Column
            field="idTipoEmpleado"
            header="#"
            body={(rowData) => rowData?.idTipoEmpleado || "Sin ID"}
          ></Column>
          <Column
            field="nombre"
            header="Nombre"
            body={(rowData) => rowData?.nombre || "Sin nombre"}
          ></Column>
          <Column
            field="descripcion"
            header="Descripción"
            body={(rowData) => rowData?.descripcion || "Sin descripción"}
          ></Column>
          <Column
            header="Acciones"
            body={(rowData) => (
              <div className="flex gap-2">
                <Link to={`editar-tipo-empleado/${rowData?.idTipoEmpleado}`}>
                  <Button
                    icon="pi pi-pencil"
                    className="p-button-sm p-button-text p-button-warning"
                    tooltip="Editar"
                    tooltipOptions={{ position: "top" }}
                  />
                </Link>
                <Button
                  icon="pi pi-trash"
                  className="p-button-sm p-button-text p-button-danger"
                  tooltip="Eliminar"
                  tooltipOptions={{ position: "top" }}
                  onClick={() => handleEliminar(rowData?.idTipoEmpleado)}
                />
              </div>
            )}
          ></Column>
        </DataTable>
      </Card>
    </>
  );
};

export default ListarTipoEmpleado;
