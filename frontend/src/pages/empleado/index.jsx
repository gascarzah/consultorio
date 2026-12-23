import { BuscadorTabla } from "../../components/BuscadorTabla";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { useState, useEffect, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { eliminarEmpleado, getEmpleadosPaginado } from "../../slices/empleadoSlice";

import { Link, useNavigate } from "react-router-dom";
import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { Card } from "primereact/card";
import { Tag } from "primereact/tag";
import { toast } from "react-toastify";
import { SweetDelete } from "../../utils";

const ListarEmpleado = () => {
  const { empleados, total, loading } = useSelector((state) => state.empleado);
  const [listEmpleados, setListEmpleados] = useState([]);

  const [currentPage, setCurrentPage] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [globalFilter, setGlobalFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const fetchEmpleados = useCallback(() => {
    const params = {
      page: currentPage,
      size: itemsPerPage,
    };
    if (searchTerm?.trim()) {
      params.search = searchTerm.trim();
    }
    dispatch(getEmpleadosPaginado(params));
  }, [dispatch, currentPage, itemsPerPage, searchTerm]);

  useEffect(() => {
    fetchEmpleados();
  }, [fetchEmpleados]);

  // Debounce: texto de búsqueda aplicado al backend
  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setSearchTerm((globalFilter || "").trim());
      setCurrentPage(0);
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [globalFilter]);

  const handleEditar = (empleado) => {
    if (empleado.idEmpleado) {
      navigate(`/dashboard/listar-empleado/editar-empleado/${empleado.idEmpleado}`);
    } else {
      toast.error(VALIDATION_MESSAGES.ERROR.ID_EMPLEADO);
    }
  };

  // Actualizar listEmpleados cuando cambien los empleados del store
  useEffect(() => {
    if (empleados) {
      setListEmpleados(empleados);
    }
  }, [empleados, loading]);

  // Manejar cambio de página
  const handlePageChange = (e) => {
    setCurrentPage(e.page);
    setItemsPerPage(e.rows);
  };

  const recargarEmpleados = () => {
    fetchEmpleados();
  };

  const handleEliminar = (idEmpleado) => {
    if (!idEmpleado) return;
    SweetDelete(idEmpleado, async (id) => {
      try {
        await dispatch(eliminarEmpleado(id)).unwrap();
        recargarEmpleados();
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
                placeholder="Buscar empleados por nombre, apellido o documento..."
                terminoActivo={searchTerm}
                cargando={loading}
              />
            </div>
            <div className="flex gap-2">
              <Link to={"agregar-empleado"}>
                <Button
                  icon="pi pi-plus"
                  className="p-button-sm p-button-success bg-green-600 hover:bg-green-700 text-white"
                  label="Agregar Empleado"
                />
              </Link>
              <Button
                icon="pi pi-refresh"
                className="p-button-sm p-button-outlined"
                tooltip="Actualizar"
                aria-label="Actualizar"
                loading={loading}
                onClick={() => fetchEmpleados()}
              />
            </div>
          </div>
        </div>

        <DataTable
          value={listEmpleados}
          paginator
          rows={itemsPerPage}
          totalRecords={total || 0}
          lazy={true}
          onPage={handlePageChange}
          className="p-datatable-sm"
          emptyMessage={
            searchTerm
              ? `No se encontraron empleados que coincidan con "${searchTerm}"`
              : "No hay empleados registrados"
          }
          loading={loading}
          rowsPerPageOptions={[5, 10, 25, 50]}
          first={currentPage * itemsPerPage}
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
          currentPageReportTemplate={`Mostrando {first} a {last} de {totalRecords} empleados${searchTerm ? ` (filtrados por "${searchTerm}")` : ""}`}
        >
          <Column field="apellidoPaterno" header="Apellido Paterno"></Column>
          <Column field="apellidoMaterno" header="Apellido Materno"></Column>
          <Column field="nombres" header="Nombres"></Column>
          <Column field="direccion" header="Dirección"></Column>
          <Column
            header="Estado"
            body={() => <Tag value="Activo" severity="success" icon="pi pi-check" />}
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
                    onClick={() => handleEliminar(rowData?.idEmpleado)}
                  />
                </div>
              );
            }}
          ></Column>
        </DataTable>
      </Card>
    </>
  );
};

export default ListarEmpleado;
