import { useCallback, useEffect, useState } from "react";
import { format } from "date-fns";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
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

import {
  LISTAR_CITA,
  MENSAJE_GUARDADO_EXITOSO,
  MENSAJE_MODIFICADO_EXITOSO,
  SWEET_GUARDO,
  SWEET_MODIFICO,
  SWEET_SUCESS,
  SweetCrud,
} from "../../utils";
import Calendar from "react-calendar";
import "react-calendar/dist/Calendar.css";
import { toast } from "react-toastify";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";

const nuevaCitaSchema = Yup.object().shape({
  numeroDocumento: Yup.string().required(VALIDATION_MESSAGES.REQUIRED.MEDICO),
  idProgramacionDetalle: Yup.string().required(VALIDATION_MESSAGES.REQUIRED.DIA),
  idHorario: Yup.string().required(VALIDATION_MESSAGES.REQUIRED.HORARIO),
  idHistoriaClinica: Yup.string().required(VALIDATION_MESSAGES.REQUIRED.CLIENTE),
});

export const CitaForm = ({ cita }) => {
  const { email } = useSelector((state) => state.auth);
  const { user } = useSelector((state) => state.usuario);
  const { empleados } = useSelector((state) => state.empleado);
  const esMedico = Boolean(user?.esMedico && user?.numeroDocumento);

  const [dias, setDias] = useState([]);
  const [listaCitas, setListaCitas] = useState([]);
  const [listaHorarios, setListaHorarios] = useState([]);
  const [listaEmpleados, setListaEmpleados] = useState([]);

  const [handleSelectHistoriaClinica, setHandleSelectHistoriaClinica] = useState([]);
  const [clienteQuery, setClienteQuery] = useState("");
  const dispatch = useDispatch();
  const navigate = useNavigate();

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
  const [value, onChange] = useState(new Date());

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
    // El médico solo agenda en su propia agenda: no puede listar al resto de odontólogos (403).
    if (esMedico) {
      setListaEmpleados([{ numeroDocumento: user.numeroDocumento, etiqueta: user.nombreCompleto }]);
      return;
    }
    if (user?.idEmpresa) {
      dispatch(getOdontologosPorEmpresa(user.idEmpresa))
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
    }
  }, [user?.idEmpresa, esMedico, user?.numeroDocumento, user?.nombreCompleto, dispatch]);

  const cargarHorariosDisponibles = useCallback(
    (idProgramacionDetalle) => {
      if (!idProgramacionDetalle || !user?.idEmpresa) {
        setListaHorarios([]);
        return;
      }
      dispatch(
        getHorariosDisponibles({
          idProgramacionDetalle,
          idEmpresa: user.idEmpresa,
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
    [dispatch, user?.idEmpresa],
  );

  const getHistoriasClinicas = useCallback(() => {
    dispatch(getHistoriaClinicas())
      .unwrap()
      .then((resultado) => {
        const manyItems = resultado.map((historiaClinica) => ({
          id: historiaClinica.idHistoriaClinica,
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
            idEmpresa: user.idEmpresa,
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
    [dispatch, user?.idEmpresa],
  );
  useEffect(() => {
    if (!cita?.idCita || !user?.idEmpresa) return;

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
    user?.idEmpresa,
  ]);

  // El médico agenda siempre en su propia agenda: queda preseleccionado.
  useEffect(() => {
    if (!esMedico || cita?.idCita || prefillMedico || !user?.idEmpresa) return;
    setPrefill((p) => ({ ...p, numeroDocumento: user.numeroDocumento }));
    handleProgramacionDetallada(user.numeroDocumento);
  }, [
    esMedico,
    cita?.idCita,
    prefillMedico,
    user?.idEmpresa,
    user?.numeroDocumento,
    handleProgramacionDetallada,
  ]);

  // Precarga desde la agenda, paso 1: médico -> sus días programados.
  useEffect(() => {
    if (!prefillMedico || !user?.idEmpresa) return;
    setPrefill((p) => ({ ...p, numeroDocumento: prefillMedico }));
    handleProgramacionDetallada(prefillMedico);
  }, [prefillMedico, user?.idEmpresa, handleProgramacionDetallada]);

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

  const handleSubmit = (values, resetForm) => {
    const idHistoriaClinicaSeleccionada =
      values.idHistoriaClinica || handleSelectHistoriaClinica?.id;
    if (!idHistoriaClinicaSeleccionada) {
      toast.error(VALIDATION_MESSAGES.ERROR.CLIENTE_LISTA);
      return;
    }

    if (cita?.idCita) {
      dispatch(
        editarCita({
          ...values,
          idHistoriaClinica: idHistoriaClinicaSeleccionada,
          atendido: false,
        }),
      )
        .unwrap()
        .then((resultado) => {
          SweetCrud(SWEET_MODIFICO, SWEET_SUCESS);
          navigate(LISTAR_CITA);
        })
        .catch((errores) => {});
    } else {
      const valores = {
        ...values,
        idHistoriaClinica: idHistoriaClinicaSeleccionada,
        atendido: false,
      };

      dispatch(registrarCita(valores))
        .unwrap()
        .then((resultado) => {
          SweetCrud(SWEET_GUARDO, SWEET_SUCESS);
          navigate(LISTAR_CITA);
        })
        .catch((errores) => {
          toast.error(errores.message);
        });
    }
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

  const sugerenciasCliente = clienteQuery.trim()
    ? listaHistoriaClinicas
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
      listaHistoriaClinicas.find((item) => item.name === query) ||
      listaHistoriaClinicas.find((item) => (item.name || "").trim().toLowerCase() === normalized);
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
          idCita: cita?.idCita ?? "",
          numeroDocumento:
            cita?.programacionDetalle?.empleado?.numeroDocumento ?? prefill.numeroDocumento,
          idProgramacionDetalle:
            cita?.programacionDetalle?.idProgramacionDetalle ?? prefill.idProgramacionDetalle,
          idHorario: cita?.horario?.idHorario ?? prefill.idHorario,
          idHistoriaClinica: cita?.historiaClinica?.idHistoriaClinica ?? "",
        }}
        enableReinitialize={true}
        onSubmit={(values, { resetForm }) => {
          handleSubmit(values, resetForm);
        }}
        validationSchema={nuevaCitaSchema}
      >
        {({ errors, touched, values, handleChange, setFieldValue }) => {
          return (
            <Form className="my-10 bg-white shadow rounded p-10 w-2/5 flex flex-col ">
              <div className="my-3">
                <label
                  htmlFor="numeroDocumento"
                  className="uppercase text-gray-600 block font-bold"
                >
                  Medico
                </label>
                <Field
                  as="select"
                  id="numeroDocumento"
                  name="numeroDocumento"
                  value={values.numeroDocumento}
                  className="w-full mt-3 p-3 border rounded-xl bg-gray-50 disabled:opacity-70"
                  disabled={esMedico}
                  onChange={async (e) => {
                    const { value } = e.target;
                    setFieldValue("numeroDocumento", value);
                    handleProgramacionDetallada(value);
                  }}
                >
                  <option value="" label="Selecciona medico">
                    Selecciona un Medico
                  </option>
                  {medicoActual &&
                    !empleadosList.some(
                      (e) => e.numeroDocumento === medicoActual.numeroDocumento,
                    ) && (
                      <option value={medicoActual.numeroDocumento}>
                        {medicoActual.apellidoPaterno} {medicoActual.apellidoMaterno},{" "}
                        {medicoActual.nombres}
                      </option>
                    )}
                  {empleadosList.length > 0 &&
                    empleadosList.map((empleado, index) => {
                      return (
                        <option
                          key={`medico-${index}-${empleado.numeroDocumento}`}
                          value={empleado.numeroDocumento}
                        >
                          {empleado.etiqueta ??
                            `${empleado.apellidoPaterno} ${empleado.apellidoMaterno}, ${empleado.nombres}`}
                        </option>
                      );
                    })}
                </Field>
                <ErrorMessage
                  name="numeroDocumento"
                  component="div"
                  className="text-red-500 text-sm mt-1"
                />
              </div>

              {/* <div className="my-3">
                  <Calendar onChange={onChange} value={value} minDate={value} /> */}
              {/* </div> */}

              <div className="my-3">
                <label
                  htmlFor="idProgramacionDetalle"
                  className="uppercase text-gray-600 block font-bold"
                >
                  Dia
                </label>
                <Field
                  as="select"
                  id="idProgramacionDetalle"
                  name="idProgramacionDetalle"
                  value={values.idProgramacionDetalle}
                  className="w-full mt-3 p-3 border rounded-xl bg-gray-50"
                  onChange={async (e) => {
                    const { value } = e.target;
                    setFieldValue("idProgramacionDetalle", value);
                    setFieldValue("idHorario", "");
                    handleCitas(value);
                    cargarHorariosDisponibles(value);
                  }}
                >
                  <option value="" label="Selecciona dia">
                    Selecciona un Dia
                  </option>
                  {diaActual &&
                    !diasList.some(
                      (d) => d.idProgramacionDetalle === diaActual.idProgramacionDetalle,
                    ) && (
                      <option value={diaActual.idProgramacionDetalle}>
                        {diaActual.diaSemana} (
                        {diaActual.fecha
                          ? diaActual.fecha.split("-").reverse().join("/")
                          : "Sin fecha"}
                        )
                      </option>
                    )}
                  {diasList.length > 0 &&
                    diasList.map((item, index) => {
                      const fechaFormateada = item.fecha
                        ? item.fecha.split("-").reverse().join("/")
                        : "Sin fecha";
                      return (
                        <option
                          key={`dia-${index}-${item.idProgramacionDetalle}`}
                          value={item.idProgramacionDetalle}
                        >
                          {item.diaSemana} ({fechaFormateada})
                        </option>
                      );
                    })}
                </Field>
                <ErrorMessage
                  name="idProgramacionDetalle"
                  component="div"
                  className="text-red-500 text-sm mt-1"
                />
              </div>

              <div className="my-3">
                <label htmlFor="idHorario" className="uppercase text-gray-600 block font-bold">
                  Horario
                </label>
                <Field
                  as="select"
                  id="idHorario"
                  name="idHorario"
                  value={values.idHorario}
                  className="w-full mt-3 p-3 border rounded-xl bg-gray-50"
                  onChange={async (e) => {
                    const { value } = e.target;
                    setFieldValue("idHorario", value);
                  }}
                >
                  <option value="" label="Selecciona horario">
                    Selecciona un Horario
                  </option>
                  {horariosList.length > 0 &&
                    horariosList.map((item, index) => {
                      return (
                        <option key={`horario-${index}-${item.idHorario}`} value={item.idHorario}>
                          {item.descripcion}
                        </option>
                      );
                    })}
                </Field>
                <ErrorMessage
                  name="idHorario"
                  component="div"
                  className="text-red-500 text-sm mt-1"
                />
              </div>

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

                      {listaHistoriaClinicas?.map((item, index) => {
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
              <div>
                <button
                  type="submit"
                  className="bg-sky-500 hover:bg-sky-600 text-white font-bold py-3 px-6 rounded-lg shadow-lg hover:shadow-xl transition-all duration-300 w-full uppercase"
                >
                  {cita?.idCita ? "Actualizar Cita" : "Registrar Cita"}
                </button>
              </div>
            </Form>
          );
        }}
      </Formik>
    </>
  );
};
