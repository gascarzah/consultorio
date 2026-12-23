import { BuscadorTabla } from "../../components/BuscadorTabla";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { useState, useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { eliminarUsuario, getUsuariosPaginado } from "../../slices/usuarioSlice";
import { toast } from "react-toastify";
import { SweetDelete } from "../../utils";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { Card } from "primereact/card";

const ListarUsuario = () => {
  const { usuarios, total, loading } = useSelector((state) => state.usuario);
  const [listUsuarios, setListUsuarios] = useState([]);

  const [currentPage, setCurrentPage] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [globalFilter, setGlobalFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const dispatch = useDispatch();

  const fetchUsuarios = useCallback(() => {
    const params = {
      page: currentPage,
      size: itemsPerPage,
    };
    if (searchTerm?.trim()) {
      params.search = searchTerm.trim();
    }
    dispatch(getUsuariosPaginado(params));
  }, [dispatch, currentPage, itemsPerPage, searchTerm]);

  useEffect(() => {
    fetchUsuarios();
  }, [fetchUsuarios]);

  // Debounce: texto de búsqueda aplicado al backend (mismo patrón que otros listados)
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setSearchTerm((globalFilter || "").trim());
      setCurrentPage(0);
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [globalFilter]);

  // Actualizar listUsuarios cuando cambien los usuarios del store
  useEffect(() => {
    if (usuarios) {
      setListUsuarios(usuarios);
    }
  }, [usuarios, loading]);

  // Manejar cambio de página
  const handlePageChange = (e) => {
    setCurrentPage(e.page);
    setItemsPerPage(e.rows);
  };

  const recargarUsuarios = () => {
    fetchUsuarios();
  };

  const handleEliminar = (idUsuario) => {
    if (!idUsuario) return;
    SweetDelete(idUsuario, async (id) => {
      try {
        await dispatch(eliminarUsuario(id)).unwrap();
        recargarUsuarios();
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
                placeholder="Buscar usuarios por nombre, empresa, rol..."
                terminoActivo={searchTerm}
                cargando={loading}
              />
            </div>
            <div className="flex gap-2">
              <Link to="/dashboard/listar-usuario/agregar-usuario">
                <Button
                  icon="pi pi-plus"
                  className="p-button-sm p-button-success bg-green-600 hover:bg-green-700 text-white"
                  label="Agregar Usuario"
                />
              </Link>
              <Button
                icon="pi pi-refresh"
                className="p-button-sm p-button-outlined"
                tooltip="Actualizar"
                aria-label="Actualizar"
                loading={loading}
                onClick={() => fetchUsuarios()}
              />
            </div>
          </div>
        </div>

        <DataTable
          value={listUsuarios}
          paginator
          rows={itemsPerPage}
          totalRecords={total || 0}
          lazy={true}
          onPage={handlePageChange}
          className="p-datatable-sm"
          emptyMessage={
            searchTerm
              ? `No se encontraron usuarios que coincidan con "${searchTerm}"`
              : "No hay usuarios registrados"
          }
          loading={loading}
          rowsPerPageOptions={[5, 10, 25, 50]}
          first={currentPage * itemsPerPage}
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
          currentPageReportTemplate={`Mostrando {first} a {last} de {totalRecords} usuarios${searchTerm ? ` (filtrados por "${searchTerm}")` : ""}`}
        >
          <Column
            field="email"
            header="Email"
            body={(rowData) => rowData?.email || "Sin email"}
          ></Column>
          <Column
            field="empresa"
            header="Empresa"
            body={(rowData) => rowData?.empleado?.empresa?.nombre || "Sin empresa"}
          ></Column>
          <Column
            field="documento"
            header="Documento"
            body={(rowData) => rowData?.empleado?.numeroDocumento || "Sin documento"}
          ></Column>
          <Column
            field="nombre"
            header="Nombre"
            body={(rowData) => {
              const apellidoPaterno = rowData?.empleado?.apellidoPaterno || "";
              const apellidoMaterno = rowData?.empleado?.apellidoMaterno || "";
              const nombres = rowData?.empleado?.nombres || "";
              return `${apellidoPaterno} ${apellidoMaterno}, ${nombres}`.trim() || "Sin nombre";
            }}
          ></Column>
          <Column
            field="rol"
            header="Rol"
            body={(rowData) => rowData?.roles?.[0]?.nombre || "Sin rol"}
          ></Column>
          <Column
            header="Acciones"
            body={(rowData) => (
              <div className="flex gap-2">
                <Link to={`/dashboard/listar-usuario/editar-usuario/${rowData?.idUsuario}`}>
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
                  onClick={() => handleEliminar(rowData?.idUsuario)}
                />
              </div>
            )}
          ></Column>
        </DataTable>
      </Card>
    </>
  );
};

export default ListarUsuario;
