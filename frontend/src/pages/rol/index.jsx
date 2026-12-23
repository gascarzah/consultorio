import { BuscadorTabla } from "../../components/BuscadorTabla";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { useState } from "react";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Outlet } from "react-router-dom";

import { Pagination } from "../../components/Pagination";
import { eliminarRol, getRolesPaginado } from "../../slices/rolSlice";
import { SweetDelete } from "../../utils";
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
const ListarRol = () => {
  const { roles, prev, next, total, loading } = useSelector((state) => state.rol);
  const [listRoles, setListRoles] = useState([]);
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
    dispatch(getRolesPaginado(params));
  }, [dispatch, currentPage, itemsPerPage, searchTerm]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setCurrentPage(0);
      setSearchTerm(globalFilter);
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [globalFilter]);

  useEffect(() => {
    if (roles) {
      setListRoles(roles);
    }
  }, [roles]);

  const recargarRoles = () => {
    dispatch(
      getRolesPaginado({
        page: currentPage,
        size: itemsPerPage,
        ...(searchTerm?.trim() ? { search: searchTerm.trim() } : {}),
      }),
    );
  };

  const handleEliminar = (idRol) => {
    if (!idRol) return;
    SweetDelete(idRol, async (id) => {
      try {
        await dispatch(eliminarRol(id)).unwrap();
        recargarRoles();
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
                placeholder="Buscar roles por nombre..."
                terminoActivo={globalFilter}
              />
            </div>
            <div className="flex gap-2">
              <Link to={"agregar-rol"}>
                <Button
                  icon="pi pi-plus"
                  className="p-button-sm p-button-success bg-green-600 hover:bg-green-700 text-white"
                  label="Agregar Rol"
                />
              </Link>
              <Button
                icon="pi pi-refresh"
                className="p-button-sm p-button-outlined"
                tooltip="Actualizar"
                aria-label="Actualizar"
                onClick={() => {
                  dispatch(
                    getRolesPaginado({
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
          value={listRoles}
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
              : "No hay roles registrados"
          }
          loading={loading}
          rowsPerPageOptions={[5, 10, 25, 50]}
          first={currentPage * itemsPerPage}
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
          currentPageReportTemplate="Mostrando {first} a {last} de {totalRecords} roles"
          globalFilter={globalFilter}
          globalFilterFields={["idRol", "nombre"]}
        >
          <Column field="idRol" header="#" body={(rowData) => rowData?.idRol || "Sin ID"}></Column>
          <Column
            field="nombre"
            header="Nombre"
            body={(rowData) => rowData?.nombre || "Sin nombre"}
          ></Column>
          <Column
            header="Acciones"
            body={(rowData) => (
              <div className="flex gap-2">
                <Link to={`editar-rol/${rowData?.idRol}`}>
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
                  onClick={() => handleEliminar(rowData?.idRol)}
                />
              </div>
            )}
          ></Column>
        </DataTable>
      </Card>
    </>
  );
};

export default ListarRol;
