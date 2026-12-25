import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { Link, useSearchParams } from "react-router-dom";
import { Formik, Field, Form, ErrorMessage } from "formik";
import * as Yup from "yup";
import { useDispatch, useSelector } from "react-redux";

import {
  resetState,
  getCitasIdProgramacionDetalle,
  registrarCita,
  editarCita,
} from "../../slices/citaSlice";
import { getOdontologosPorEmpresa } from "../../slices/empleadoSlice";
import { getProgramacionDetalles } from "../../slices/programacionDetalleSlice";
import { getHorariosDisponibles } from "../../slices/horarioSlice";
import { getHistoriaClinicas } from "../../slices/historiaClinicaSlice";
import { getUsuario } from "../../slices/usuarioSlice";
import { getEmpresas } from "../../slices/empresaSlice";
import { esRolSuper, getEmpresaFiltro } from "../../utils/empresaFiltro";

import { LISTAR_CITA } from "../../utils";
import { toast } from "react-toastify";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { useGuardar } from "../../hooks/useGuardar";
import { formatoFecha } from "../../utils/fecha";
import { BotonGuardar, CLASE_FORMULARIO, CampoEmpresa, CampoSelect } from "../form/Campo";

const nuevaCitaSchema = Yup.object().shape({
  numeroDocumento: Yup.string().required(VALIDATION_MESSAGES.REQUIRED.MEDICO),
  idProgramacionDetalle: Yup.string().required(VALIDATION_MESSAGES.REQUIRED.DIA),
  idHorario: Yup.string().required(VALIDATION_MESSAGES.REQUIRED.HORARIO),
  idHistoriaClinica: Yup.string().required(VALIDATION_MESSAGES.REQUIRED.CLIENTE),
});

const citaSchema = (isSuper) =>
  nuevaCitaSchema.shape({
    idEmpresa: isSuper
      ? Yup.string().required(VALIDATION_MESSAGES.REQUIRED.EMPRESA)
      : Yup.string().nullable(),
  });

export const CitaForm = ({ cita }) => {
  const { email, rol } = useSelector((state) => state.auth);
  const { user } = useSelector((state) => state.usuario);
  const { empresas } = useSelector((state) => state.empresa);
  const esMedico = Boolean(user?.esMedico && user?.numeroDocumento);
  const isSuper = esRolSuper(rol);

  // El SUPER agenda en la empresa que elija (al editar, la de la cita); el resto, en la suya.
  const empresaDeLaCita = cita?.horario?.idEmpresa;
  const [empresaElegida, setEmpresaElegida] = useState(getEmpresaFiltro);
  const idEmpresa = isSuper
    ? Number(empresaDeLaCita || empresaElegida) || null
    : (user?.idEmpresa ?? null);

  const [dias, setDias] = useState([]);
  const [listaCitas, setListaCitas] = useState([]);
  const [listaHorarios, setListaHorarios] = useState([]);
  const [listaEmpleados, setListaEmpleados] = useState([]);

  const [handleSelectHistoriaClinica, setHandleSelectHistoriaClinica] = useState([]);
  const [clienteQuery, setClienteQuery] = useState("");
  const dispatch = useDispatch();
  const guardar = useGuardar();

  // Precarga desde la agenda: ?fecha=YYYY-MM-DD&hora=HH:mm&medico=<documento>
  const [searchParams] = useSearchParams();
  const prefillFecha = cita?.idCita ? null : searchParams.get("fecha");
  const prefillHora = cita?.idCita ? null : searchParams.get("hora");
  const prefillMedico = cita?.idCita ? null : searchParams.get("medico");
  const [prefill, setPrefill] = useState({
    numeroDocumento: "",
    idProgramacionDetalle: "",
    idHorario: "",
  });

  const [listaHistoriaClinicas, setListaHistoriaClinicas] = useState([]);
  const normalizeToArray = (data) => {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.content)) return data.content;
    return [];
  };

  const medicoActual = cita?.programacionDetalle?.empleado
    ? {
        numeroDocumento: cita.programacionDetalle.empleado.numeroDocumento,
        apellidoPaterno: cita.programacionDetalle.empleado.apellidoPaterno || "",
        apellidoMaterno: cita.programacionDetalle.empleado.apellidoMaterno || "",
        nombres: cita.programacionDetalle.empleado.nombres || "",
      }
    : null;

  const diaActual = cita?.programacionDetalle
    ? {
        idProgramacionDetalle: cita.programacionDetalle.idProgramacionDetalle,
        diaSemana: cita.programacionDetalle.diaSemana || "Día",
        fecha: cita.programacionDetalle.fecha || "",
      }
    : null;
  const diasList = normalizeToArray(dias);
  const empleadosList = normalizeToArray(listaEmpleados);
  const horariosList = normalizeToArray(listaHorarios);

  useEffect(() => {
    if (email) {
      dispatch(getUsuario(email))
        .unwrap()
        .then((resultado) => {})
        .catch((error) => {
          console.error("Error al obtener datos del usuario:", error);
          toast.error(VALIDATION_MESSAGES.ERROR.ERROR_OBTENER_USUARIO);
        });
    }
  }, [email, dispatch]);

  useEffect(() => {
    if (isSuper) dispatch(getEmpresas());
  }, [dispatch, isSuper]);

  useEffect(() => {
    // El médico solo agenda en su propia agenda: no puede listar al resto de odontólogos (403).
    if (esMedico) {
      setListaEmpleados([{ numeroDocumento: user.numeroDocumento, etiqueta: user.nombreCompleto }]);
      return;
    }
    if (idEmpresa) {
      dispatch(getOdontologosPorEmpresa(idEmpresa))
        .unwrap()
        .then((resultado) => {
          setListaEmpleados(normalizeToArray(resultado));
        })
        .catch((errores) => {
          console.error("Error al obtener empleados:", errores);
          setListaEmpleados([]);
          toast.error(errores.message || VALIDATION_MESSAGES.ERROR.ERROR_OBTENER_EMPLEADOS);
        });
    } else {
      setListaEmpleados([]);
    }
  }, [idEmpresa, esMedico, user?.numeroDocumento, user?.nombreCompleto, dispatch]);

  const cargarHorariosDisponibles = useCallback(
    (idProgramacionDetalle) => {
      if (!idProgramacionDetalle || !idEmpresa) {
        setListaHorarios([]);
        return;
      }
      dispatch(
        getHorariosDisponibles({
          idProgramacionDetalle,
          idEmpresa,
        }),
      )
        .unwrap()
        .then((resultado) => {
          setListaHorarios(normalizeToArray(resultado));
        })
        .catch((errores) => {
          console.error("Error al obtener horarios:", errores);
          setListaHorarios([]);
          toast.error(errores.message || VALIDATION_MESSAGES.ERROR.ERROR_OBTENER_HORARIOS);
        });
    },
    [dispatch, idEmpresa],
  );

  const getHistoriasClinicas = useCallback(() => {
    dispatch(getHistoriaClinicas())
      .unwrap()
      .then((resultado) => {
        const manyItems = resultado.map((historiaClinica) => ({
          id: historiaClinica.idHistoriaClinica,
          idEmpresa: historiaClinica.idEmpresa,
          documento: historiaClinica.numeroDocumento || "",
          name: [historiaClinica.apellidoPaterno, historiaClinica.apellidoMaterno]
            .filter(Boolean)
            .join(" ")
            .concat(historiaClinica.nombres ? `, ${historiaClinica.nombres}` : ""),
        }));

        setListaHistoriaClinicas(manyItems);
      })
      .catch((errores) => {
        setListaHistoriaClinicas([]);
        toast.error(errores.message);
      });
  }, [dispatch]);

  useEffect(() => {
    getHistoriasClinicas();
  }, [getHistoriasClinicas]);

  const handleProgramacionDetallada = useCallback(
    (numeroDocumento) => {
      if (numeroDocumento) {
        dispatch(
          getProgramacionDetalles({
            numeroDocumento: numeroDocumento,
            idEmpresa,
          }),
        )
          .unwrap()
          .then((resultado) => {
            setDias(normalizeToArray(resultado));
            setListaCitas([]);
          })
          .catch((errores) => {
            setListaCitas([]);
            setDias([]);
          });
      } else {
        setListaCitas([]);
        setDias([]);
      }
    },
    [dispatch, idEmpresa],
  );
  useEffect(() => {
    if (!cita?.idCita || !idEmpresa) return;

    const numeroDocumentoMedico = cita?.programacionDetalle?.empleado?.numeroDocumento;
    if (numeroDocumentoMedico) {
      handleProgramacionDetallada(numeroDocumentoMedico);
    }

    const idHistoriaClinica = cita?.historiaClinica?.idHistoriaClinica;
    if (idHistoriaClinica) {
      setHandleSelectHistoriaClinica({ id: idHistoriaClinica });
    }

    const idProgramacionDetalle = cita?.programacionDetalle?.idProgramacionDetalle;
    if (idProgramacionDetalle) {
      cargarHorariosDisponibles(idProgramacionDetalle);
    }
  }, [
    cita?.historiaClinica?.idHistoriaClinica,
    cita?.idCita,
    cita?.programacionDetalle?.empleado?.numeroDocumento,
    cita?.programacionDetalle?.idProgramacionDetalle,
    handleProgramacionDetallada,
    cargarHorariosDisponibles,
    idEmpresa,
  ]);

  // El médico agenda siempre en su propia agenda: queda preseleccionado.
  useEffect(() => {
    if (!esMedico || cita?.idCita || prefillMedico || !idEmpresa) return;
    setPrefill((p) => ({ ...p, numeroDocumento: user.numeroDocumento }));
    handleProgramacionDetallada(user.numeroDocumento);
  }, [
    esMedico,
    cita?.idCita,
    prefillMedico,
    idEmpresa,
    user?.numeroDocumento,
    handleProgramacionDetallada,
  ]);

  // Precarga desde la agenda, paso 1: médico -> sus días programados.
  useEffect(() => {
    if (!prefillMedico || !idEmpresa) return;
    setPrefill((p) => ({ ...p, numeroDocumento: prefillMedico }));
    handleProgramacionDetallada(prefillMedico);
  }, [prefillMedico, idEmpresa, handleProgramacionDetallada]);

  // Paso 2: de esos días, el de la fecha pedida -> sus horarios disponibles.
  useEffect(() => {
    if (!prefillFecha || prefill.idProgramacionDetalle) return;
    const dia = normalizeToArray(dias).find((d) => d.fecha === prefillFecha);
    if (!dia) return;
    setPrefill((p) => ({ ...p, idProgramacionDetalle: String(dia.idProgramacionDetalle) }));
    cargarHorariosDisponibles(dia.idProgramacionDetalle);
  }, [dias, prefillFecha, prefill.idProgramacionDetalle, cargarHorariosDisponibles]);

  // Paso 3: del bloque que empieza a esa hora.
  useEffect(() => {
    if (!prefillHora || !prefill.idProgramacionDetalle || prefill.idHorario) return;
    const bloque = normalizeToArray(listaHorarios).find((h) =>
      (h.descripcion || "").trim().startsWith(prefillHora),
    );
    if (bloque) {
      setPrefill((p) => ({ ...p, idHorario: String(bloque.idHorario) }));
    }
  }, [listaHorarios, prefillHora, prefill.idProgramacionDetalle, prefill.idHorario]);

  const handleSubmit = (values) => {
    // La empresa sale de la programación, el horario y la historia: CitaRequest no la recibe.
    const { idEmpresa: _empresa, ...datosCita } = values;
    const idHistoriaClinicaSeleccionada =
      values.idHistoriaClinica || handleSelectHistoriaClinica?.id;
    if (!idHistoriaClinicaSeleccionada) {
      toast.error(VALIDATION_MESSAGES.ERROR.CLIENTE_LISTA);
      return;
    }

    // modificar reemplaza los datos de atención con lo que llegue: hay que reenviarlos o se borran.
    // Un hueco "Libre" nace atendido=true sin paciente; al asignarle uno queda pendiente.
    const yaAtendida = Boolean(cita?.atendido && cita?.historiaClinica);
    const atencion = yaAtendida
      ? {
          atendido: true,
          motivo: cita.motivo,
          diagnostico: cita.diagnostico,
          informe: cita.informe,
        }
      : { atendido: false };
    return guardar({
      editando: Boolean(cita?.idCita),
      registrar: registrarCita,
      modificar: editarCita,
      payload: {
        ...datosCita,
        idHistoriaClinica: idHistoriaClinicaSeleccionada,
        ...atencion,
      },
      ruta: LISTAR_CITA,
      alFallar: toast.error,
    });
  };

  const handleCitas = (idProgramacionDetalle) => {
    //   "handleCitas idProgramacionDetalle ====>>>>  ",
    //   idProgramacionDetalle
    // );

    if (idProgramacionDetalle) {
      dispatch(getCitasIdProgramacionDetalle(idProgramacionDetalle))
        .unwrap()
        .then((resultado) => {
          setListaCitas(resultado);
        })
        .catch((errores) => {});
    } else {
      setListaCitas([]);
    }
  };

  const fold = (value) =>
    String(value ?? "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();

  const pacientes =
    isSuper && idEmpresa
      ? listaHistoriaClinicas.filter((item) => item.idEmpresa === idEmpresa)
      : listaHistoriaClinicas;

  const sugerenciasCliente = clienteQuery.trim()
    ? pacientes
        .filter((item) => {
          const q = fold(clienteQuery.trim());
          return fold(item.name).includes(q) || fold(item.documento).includes(q);
        })
        .slice(0, 8)
    : [];

  const elegirCliente = (item, setFieldValue) => {
    setClienteQuery(item.name);
    setHandleSelectHistoriaClinica(item);
    setFieldValue("idHistoriaClinica", item.id || "");
  };

  const handleClienteQueryChange = (query, setFieldValue) => {
    setClienteQuery(query);
    const normalized = query.trim().toLowerCase();
    const match =
      pacientes.find((item) => item.name === query) ||
      pacientes.find((item) => (item.name || "").trim().toLowerCase() === normalized);
    if (match) {
      setHandleSelectHistoriaClinica(match);
      setFieldValue("idHistoriaClinica", match.id || "");
      return;
    }
    setHandleSelectHistoriaClinica([]);
    setFieldValue("idHistoriaClinica", "");
  };

  return (
    <>
      <Formik
        initialValues={{
          idEmpresa: idEmpresa ? String(idEmpresa) : "",
          idCita: cita?.idCita ?? "",
          numeroDocumento:
            cita?.programacionDetalle?.empleado?.numeroDocumento ?? prefill.numeroDocumento,
          idProgramacionDetalle:
            cita?.programacionDetalle?.idProgramacionDetalle ?? prefill.idProgramacionDetalle,
          idHorario: cita?.horario?.idHorario ?? prefill.idHorario,
          idHistoriaClinica: cita?.historiaClinica?.idHistoriaClinica ?? "",
        }}
        enableReinitialize={true}
        onSubmit={(values) => handleSubmit(values)}
        validationSchema={citaSchema(isSuper)}
      >
        {({ errors, touched, values, handleChange, setFieldValue }) => {
          return (
            <Form className={CLASE_FORMULARIO}>
              {isSuper && (
                <CampoEmpresa
                  empresas={empresas}
                  disabled={Boolean(cita?.idCita)}
                  onChange={(e) => {
                    const { value } = e.target;
                    setEmpresaElegida(value);
                    setFieldValue("idEmpresa", value);
                    setFieldValue("numeroDocumento", "");
                    setFieldValue("idProgramacionDetalle", "");
                    setFieldValue("idHorario", "");
                    setFieldValue("idHistoriaClinica", "");
                    setClienteQuery("");
                    setHandleSelectHistoriaClinica([]);
                    setDias([]);
                    setListaHorarios([]);
                  }}
                />
              )}
              <CampoSelect
                name="numeroDocumento"
                label="Médico"
                obligatorio
                disabled={esMedico}
                onChange={(e) => {
                  const { value } = e.target;
                  setFieldValue("numeroDocumento", value);
                  handleProgramacionDetallada(value);
                }}
                opciones={[
                  ...(medicoActual &&
                  !empleadosList.some((e) => e.numeroDocumento === medicoActual.numeroDocumento)
                    ? [medicoActual]
                    : []),
                  ...empleadosList,
                ]}
                valor="numeroDocumento"
                texto={(e) =>
                  e.etiqueta ?? `${e.apellidoPaterno} ${e.apellidoMaterno}, ${e.nombres}`
                }
                vacio="Selecciona un médico"
              />

              <CampoSelect
                name="idProgramacionDetalle"
                label="Día"
                obligatorio
                onChange={(e) => {
                  const { value } = e.target;
                  setFieldValue("idProgramacionDetalle", value);
                  setFieldValue("idHorario", "");
                  handleCitas(value);
                  cargarHorariosDisponibles(value);
                }}
                opciones={[
                  ...(diaActual &&
                  !diasList.some((d) => d.idProgramacionDetalle === diaActual.idProgramacionDetalle)
                    ? [diaActual]
                    : []),
                  ...diasList,
                ]}
                valor="idProgramacionDetalle"
                texto={(d) => `${d.diaSemana} (${d.fecha ? formatoFecha(d.fecha) : "Sin fecha"})`}
                vacio="Selecciona un día"
              />

              <CampoSelect
                name="idHorario"
                label="Horario"
                obligatorio
                opciones={[
                  ...(cita?.horario &&
                  String(values.idProgramacionDetalle) ===
                    String(cita.programacionDetalle?.idProgramacionDetalle) &&
                  !horariosList.some((h) => h.idHorario === cita.horario.idHorario)
                    ? [cita.horario]
                    : []),
                  ...horariosList,
                ]}
                valor="idHorario"
                texto="descripcion"
                vacio="Selecciona un horario"
              />

              <div className="my-3">
                <label htmlFor="cliente" className="uppercase text-gray-600 block font-bold">
                  Cliente
                </label>

                {cita?.idCita ? (
                  <div className="my-3">
                    <select
                      name="idHistoriaClinica"
                      value={values.idHistoriaClinica}
                      onChange={async (e) => {
                        const { value } = e.target;
                        setFieldValue("idHistoriaClinica", value);
                      }}
                      className="w-full mt-3 p-3 border rounded-xl bg-gray-50"
                    >
                      <option value="">Selecciona un cliente</option>

                      {pacientes?.map((item) => {
                        return (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                ) : (
                  <>
                    <div className="relative">
                      <input
                        type="text"
                        value={clienteQuery}
                        onChange={(e) => handleClienteQueryChange(e.target.value, setFieldValue)}
                        placeholder="Buscar por apellido, nombre o documento..."
                        autoComplete="off"
                        className="w-full mt-3 p-3 border rounded-xl bg-gray-50"
                      />
                      {sugerenciasCliente.length > 0 &&
                        fold(clienteQuery) !== fold(handleSelectHistoriaClinica?.name) && (
                          <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg">
                            {sugerenciasCliente.map((item) => (
                              <li key={item.id}>
                                <button
                                  type="button"
                                  className="w-full px-3 py-2 text-left text-sm text-gray-800 hover:bg-sky-50"
                                  onClick={() => elegirCliente(item, setFieldValue)}
                                >
                                  {item.name}
                                  {item.documento ? (
                                    <span className="ml-2 text-gray-500">{item.documento}</span>
                                  ) : null}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                    </div>
                    <Field type="hidden" name="idHistoriaClinica" />
                  </>
                )}
                <ErrorMessage
                  name="idHistoriaClinica"
                  component="div"
                  className="text-red-500 text-sm mt-1"
                />
              </div>
              <BotonGuardar entidad="Cita" editando={Boolean(cita?.idCita)} />
            </Form>
          );
        }}
      </Formik>
    </>
  );
};
