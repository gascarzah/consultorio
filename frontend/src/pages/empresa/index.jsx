import { BuscadorTabla } from "../../components/BuscadorTabla";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { useState, useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Outlet } from "react-router-dom";
import { eliminarEmpresa, getEmpresasPaginado } from "../../slices/empresaSlice";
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
const ListarEmpresa = () => {
  const { empresas, prev, next, total, loading } = useSelector((state) => state.empresa);
  const [listEmpresas, setListEmpresas] = useState([]);
  const [globalFilter, setGlobalFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const [currentPage, setCurrentPage] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [disabledPrev, setDisabledPrev] = useState(false);
  const [disabledNext, setDisabledNext] = useState(false);
  const [modal, setModal] = useState(false);

  const dispatch = useDispatch();

  const fetchEmpresas = useCallback(() => {
    const params = {
      page: currentPage,
      size: itemsPerPage,
    };
    if (searchTerm?.trim()) {
      params.search = searchTerm.trim();
    }
    dispatch(getEmpresasPaginado(params));
  }, [dispatch, currentPage, itemsPerPage, searchTerm]);

  useEffect(() => {
    fetchEmpresas();
  }, [fetchEmpresas]);

  // Debounce: texto de búsqueda aplicado al backend
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setSearchTerm((globalFilter || "").trim());
      setCurrentPage(0);
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [globalFilter]);

  // Actualizar lista cuando cambien los datos
  useEffect(() => {
    if (empresas) {
      setListEmpresas(empresas);
    }
  }, [empresas]);

  // Manejar cambio de página
  const handlePageChange = (e) => {
    setCurrentPage(e.page);
    setItemsPerPage(e.rows);
  };

  const handleEliminar = (idEmpresa) => {
    if (!idEmpresa) return;
    SweetDelete(idEmpresa, async (id) => {
      try {
        await dispatch(eliminarEmpresa(id)).unwrap();
        fetchEmpresas();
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
                placeholder="Buscar empresas por nombre..."
                terminoActivo={searchTerm}
              />
            </div>
            <div className="flex gap-2">
              <Link to={"agregar-empresa"}>
                <Button
                  icon="pi pi-plus"
                  className="p-button-sm p-button-success bg-green-600 hover:bg-green-700 text-white"
                  label="Agregar Empresa"
                />
              </Link>
              <Button
                icon="pi pi-refresh"
                className="p-button-sm p-button-outlined"
                tooltip="Actualizar"
                aria-label="Actualizar"
                loading={loading}
                onClick={() => fetchEmpresas()}
              />
            </div>
          </div>
        </div>

        <DataTable
          value={listEmpresas}
          paginator
          rows={itemsPerPage}
          totalRecords={total || 0}
          lazy={true}
          onPage={handlePageChange}
          className="p-datatable-sm"
          emptyMessage={
            searchTerm
              ? `No se encontraron empresas que coincidan con "${searchTerm}"`
              : "No hay empresas registradas"
          }
          loading={loading}
          rowsPerPageOptions={[5, 10, 25, 50]}
          first={currentPage * itemsPerPage}
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
          currentPageReportTemplate={`Mostrando {first} a {last} de {totalRecords} empresas${searchTerm ? ` (filtradas por "${searchTerm}")` : ""}`}
        >
          <Column
            field="idEmpresa"
            header="#"
            body={(rowData) => rowData?.idEmpresa || "Sin ID"}
          ></Column>
          <Column
            field="nombre"
            header="Nombre"
            body={(rowData) => rowData?.nombre || "Sin nombre"}
          ></Column>
          <Column
            header="Acciones"
            body={(rowData) => (
              <div className="flex gap-2">
                <Link to={`editar-empresa/${rowData?.idEmpresa}`}>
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
                  onClick={() => handleEliminar(rowData?.idEmpresa)}
                />
              </div>
            )}
          ></Column>
        </DataTable>
      </Card>
    </>
  );
};

export default ListarEmpresa;
