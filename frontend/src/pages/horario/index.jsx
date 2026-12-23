import { BuscadorTabla } from "../../components/BuscadorTabla";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import { eliminarHorario, getHorariosPaginado } from "../../slices/horarioSlice";
import { SweetDelete } from "../../utils";
import { toast } from "react-toastify";

import { DataTable } from "primereact/datatable";
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { Card } from "primereact/card";
import { Tag } from "primereact/tag";

const headers = ["DESCRIPCION", "ACCIONES"];

const ListarHorario = () => {
  const { horarios, total, loading } = useSelector((state) => state.horario);
  const [listHorarios, setListHorarios] = useState([]);

  const [currentPage, setCurrentPage] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(5);
  const [globalFilter, setGlobalFilter] = useState("");
  const [searchTerm, setSearchTerm] = useState("");

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleEditar = (horario) => {
    if (horario.idHorario) {
      navigate(`/dashboard/listar-horario/editar-horario/${horario.idHorario}`);
    } else {
      toast.error(VALIDATION_MESSAGES.ERROR.ID_HORARIO);
    }
  };

  const handleEliminar = (idHorario) => {
    if (!idHorario) return;
    SweetDelete(idHorario, async (id) => {
      try {
        await dispatch(eliminarHorario(id)).unwrap();
        dispatch(getHorariosPaginado({ page: currentPage, size: itemsPerPage }));
      } catch (error) {
        toast.error(error?.message || VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_ELIMINAR);
        return false;
      }
    });
  };

  useEffect(() => {
    const params = {
      page: currentPage,
      size: itemsPerPage,
      ...(searchTerm?.trim() ? { search: searchTerm.trim() } : {}),
    };
    dispatch(getHorariosPaginado(params));
  }, [dispatch, currentPage, itemsPerPage, searchTerm]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      setCurrentPage(0);
      setSearchTerm(globalFilter);
    }, 300);
    return () => clearTimeout(timeoutId);
  }, [globalFilter]);

  useEffect(() => {
    if (horarios) {
      setListHorarios(horarios);
    }
  }, [horarios]);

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
                placeholder="Buscar horarios por descripción..."
                terminoActivo={globalFilter}
              />
            </div>
            <div className="flex gap-2">
              <Link to={"agregar-horario"}>
                <Button
                  icon="pi pi-plus"
                  className="p-button-sm p-button-success bg-green-600 hover:bg-green-700 text-white"
                  label="Agregar Horario"
                />
              </Link>
              <Button
                icon="pi pi-refresh"
                className="p-button-sm p-button-outlined"
                tooltip="Actualizar"
                aria-label="Actualizar"
                onClick={() => {
                  dispatch(
                    getHorariosPaginado({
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
          value={listHorarios}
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
              : "No hay horarios registrados"
          }
          loading={loading}
          rowsPerPageOptions={[5, 10, 25, 50]}
          first={currentPage * itemsPerPage}
          paginatorTemplate="FirstPageLink PrevPageLink PageLinks NextPageLink LastPageLink RowsPerPageDropdown"
          currentPageReportTemplate="Mostrando {first} a {last} de {totalRecords} horarios"
          globalFilter={globalFilter}
          globalFilterFields={["idHorario", "descripcion", "idEmpresa"]}
        >
          <Column field="descripcion" header="Descripción"></Column>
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
                    onClick={() => handleEliminar(rowData?.idHorario)}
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

export default ListarHorario;
