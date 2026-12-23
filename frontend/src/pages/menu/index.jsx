import { BuscadorTabla } from "../../components/BuscadorTabla";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { eliminarMenu, getMenusPaginado } from "../../slices/menuSlice";
import { SweetDelete } from "../../utils";

import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { Card } from "primereact/card";
import { Tag } from "primereact/tag";
import { toast } from "react-toastify";

const ListarMenu = () => {
  const { menus, total, loading } = useSelector((state) => state.menu);
  const [listMenus, setListMenus] = useState([]);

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
    dispatch(getMenusPaginado(params));
  }, [dispatch, currentPage, itemsPerPage, searchTerm]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setCurrentPage(0);
      setSearchTerm(globalFilter);
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [globalFilter]);

  useEffect(() => {
    if (menus) {
      setListMenus(menus);
    }
  }, [menus]);

  const recargarMenus = () => {
    dispatch(
      getMenusPaginado({
        page: currentPage,
        size: itemsPerPage,
        ...(searchTerm?.trim() ? { search: searchTerm.trim() } : {}),
      }),
    );
  };

  const handleEliminar = (idMenu) => {
    if (!idMenu) return;
    SweetDelete(idMenu, async (id) => {
      try {
        await dispatch(eliminarMenu(id)).unwrap();
        recargarMenus();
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
                placeholder="Buscar menús por nombre..."
                terminoActivo={globalFilter}
              />
            </div>
            <div className="flex gap-2">
              <Link to={"agregar-menu"}>
                <Button
                  icon="pi pi-plus"
                  className="p-button-sm p-button-success bg-green-600 hover:bg-green-700 text-white"
                  label="Agregar Menú"
                />
              </Link>
              <Button
                icon="pi pi-refresh"
                className="p-button-sm p-button-outlined"
                tooltip="Actualizar"
                aria-label="Actualizar"
                onClick={() => {
                  dispatch(
                    getMenusPaginado({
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
          value={listMenus}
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
              : "No hay menús registrados"
          }
          loading={loading}
          rowsPerPageOptions={[5, 10, 25, 50]}
          first={currentPage * itemsPerPage}
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
          currentPageReportTemplate="Mostrando {first} a {last} de {totalRecords} menús"
          globalFilter={globalFilter}
          globalFilterFields={["idMenu", "nombre", "path"]}
        >
          <Column
            field="idMenu"
            header="#"
            body={(rowData) => rowData?.idMenu || "Sin ID"}
          ></Column>
          <Column
            field="nombre"
            header="Nombre"
            body={(rowData) => rowData?.nombre || "Sin nombre"}
          ></Column>
          <Column
            header="Estado"
            body={(rowData) => (
              <Tag
                value={rowData?.activo ? "ACTIVO" : "INACTIVO"}
                severity={rowData?.activo ? "success" : "danger"}
                icon={rowData?.activo ? "pi pi-check" : "pi pi-times"}
              />
            )}
          ></Column>
          <Column
            header="Acciones"
            body={(rowData) => (
              <div className="flex gap-2">
                <Link to={`editar-menu/${rowData?.idMenu}`}>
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
                  onClick={() => handleEliminar(rowData?.idMenu)}
                />
              </div>
            )}
          ></Column>
        </DataTable>
      </Card>
    </>
  );
};

export default ListarMenu;
