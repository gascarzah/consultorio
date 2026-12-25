import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Formik, Form } from "formik";
import * as Yup from "yup";
import { registerLocale, setDefaultLocale } from "react-datepicker";
import { Switch } from "../Switch";
import "react-datepicker/dist/react-datepicker.css";
import { es } from "date-fns/locale";
import { useDispatch, useSelector } from "react-redux";

import { getEmpleadosPorEmpresa, getOdontologosPorEmpresa } from "../../slices/empleadoSlice";
import { getUsuario } from "../../slices/usuarioSlice";
import { getEmpresas } from "../../slices/empresaSlice";
import { getEmpresaFiltro } from "../../utils/empresaFiltro";

import {
  modificarProgramacionDetalle,
  registrarProgramacionDetalle,
  resetState,
} from "../../slices/programacionDetalleSlice";
import { getProgramacionActivo } from "../../slices/programacionSlice";
import { LISTAR_PROGRAMACION_DETALLE } from "../../utils";

import { toast } from "react-toastify";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { useGuardar } from "../../hooks/useGuardar";
import { BotonGuardar, CLASE_FORMULARIO, CampoSelect } from "../form/Campo";

registerLocale("es", es);

const programacionDetalleSchema = Yup.object().shape({
  idEmpleado: Yup.string().required(VALIDATION_MESSAGES.REQUIRED.MEDICO),
});

/** True si el día (0 = lunes .. 5 = sábado) de esa semana ya quedó en el pasado. */
const diaYaPaso = (strFechaInicial, indiceDia) => {
  const partes = String(strFechaInicial || "").split("/");
  if (partes.length !== 3) return false;
  const [d, m, y] = partes.map(Number);
  const fechaDia = new Date(y, m - 1, d + indiceDia);
  const hoy = new Date();
  hoy.setHours(0, 0, 0, 0);
  return fechaDia < hoy;
};

export const ProgramacionDetalleForm = ({ programacionDetalle }) => {
  const { empleados } = useSelector((state) => state.empleado);
  const { empresas } = useSelector((state) => state.empresa);
  const { user } = useSelector((state) => state.usuario);
  const { email, rol } = useSelector((state) => state.auth);
  const isSuper = String(rol?.nombre || "").toUpperCase() === "SUPER";
  const empresaIdUsuario = user?.idEmpresa ?? null;
  const medicos = Array.isArray(empleados) ? empleados : [];
  const arrChecked = programacionDetalle?.listaDias ?? "";
  const editando = Boolean(programacionDetalle?.empleado);
  const empresaInicialSuper = editando
    ? String(programacionDetalle?.programacionDetalles?.[0]?.programacion?.idEmpresa || "")
    : getEmpresaFiltro();
  const [programacion, setProgramacion] = useState();
  const [idEmpresaSeleccionada, setIdEmpresaSeleccionada] = useState(empresaInicialSuper);
  const [dias, setDias] = useState([]);
  const [checkedLunes, setCheckedLunes] = useState(false);
  const [checkedMartes, setCheckedMartes] = useState(false);
  const [checkedMiercoles, setCheckedMiercoles] = useState(false);
  const [checkedJueves, setCheckedJueves] = useState(false);
  const [checkedViernes, setCheckedViernes] = useState(false);
  const [checkedSabado, setCheckedSabado] = useState(false);
  const [checkedState, setCheckedState] = useState(new Array(dias.length).fill(false));

  const estado = true;
  const dispatch = useDispatch();
  const guardar = useGuardar();

  const cargarMedicos = useCallback(
    (idEmpresa) => {
      if (!idEmpresa) return;
      dispatch(getOdontologosPorEmpresa(idEmpresa))
        .unwrap()
        .then((lista) => {
          if (Array.isArray(lista) && lista.length > 0) return;
          return dispatch(getEmpleadosPorEmpresa(idEmpresa)).unwrap();
        })
        .catch(() => {
          dispatch(getEmpleadosPorEmpresa(idEmpresa));
        });
    },
    [dispatch],
  );

  const handleChangeLunes = (checked) => {
    setCheckedLunes(checked);
  };
  const handleChangeMartes = (checked) => {
    setCheckedMartes(checked);
  };
  const handleChangeMiercoles = (checked) => {
    setCheckedMiercoles(checked);
  };
  const handleChangeJueves = (checked) => {
    setCheckedJueves(checked);
  };
  const handleChangeViernes = (checked) => {
    setCheckedViernes(checked);
  };
  const handleChangeSabado = (checked) => {
    setCheckedSabado(checked);
  };
  const detalleProgramacion = programacionDetalle?.programacionDetalles?.[0]?.programacion;
  const idProgramacionResuelta =
    detalleProgramacion?.idProgramacion ??
    programacionDetalle?.programacionDetalles?.[0]?.programacion?.idProgramacion ??
    programacion?.idProgramacion;
  const fechasProgramacion = {
    strFechaInicial: detalleProgramacion?.strFechaInicial || programacion?.strFechaInicial,
    strFechaFinal: detalleProgramacion?.strFechaFinal || programacion?.strFechaFinal,
  };

  useEffect(() => {
    const empresaParaActivo = isSuper
      ? idEmpresaSeleccionada
        ? Number(idEmpresaSeleccionada)
        : null
      : empresaIdUsuario;
    dispatch(getProgramacionActivo(empresaParaActivo || undefined))
      .unwrap()
      .then((resultado) => {
        if (!detalleProgramacion) {
          setProgramacion(resultado);
        }
      })
      .catch(() => {});
  }, [dispatch, empresaIdUsuario, isSuper, idEmpresaSeleccionada, detalleProgramacion]);

  useEffect(() => {
    if (detalleProgramacion) {
      setProgramacion(detalleProgramacion);
      if (detalleProgramacion.idEmpresa) {
        setIdEmpresaSeleccionada(String(detalleProgramacion.idEmpresa));
      }
    }
  }, [detalleProgramacion]);

  useEffect(() => {
    if (email) {
      dispatch(getUsuario(email));
    }
  }, [dispatch, email]);

  useEffect(() => {
    if (isSuper) {
      dispatch(getEmpresas());
    }
  }, [dispatch, isSuper]);

  useEffect(() => {
    if (isSuper) {
      if (idEmpresaSeleccionada) {
        cargarMedicos(Number(idEmpresaSeleccionada));
      }
      return;
    }
    if (empresaIdUsuario) {
      cargarMedicos(empresaIdUsuario);
    }
  }, [cargarMedicos, empresaIdUsuario, isSuper, idEmpresaSeleccionada]);

  useEffect(() => {
    if (arrChecked) {
      setCheckedLunes(arrChecked[0]);
      setCheckedMartes(arrChecked[1]);
      setCheckedMiercoles(arrChecked[2]);
      setCheckedJueves(arrChecked[3]);
      setCheckedViernes(arrChecked[4]);
      setCheckedSabado(arrChecked[5]);
    }
  }, [arrChecked]);

  const handleSubmit = (values, resetForm) => {
    const idEmpresaToSend = isSuper
      ? Number(idEmpresaSeleccionada || values.idEmpresa)
      : Number(empresaIdUsuario);

    if (!idEmpresaToSend) {
      toast.error(VALIDATION_MESSAGES.ERROR.EMPRESA_USUARIO);
      return;
    }

    values.checked = [
      checkedLunes ? 0 : "",
      checkedMartes ? 1 : "",
      checkedMiercoles ? 2 : "",
      checkedJueves ? 3 : "",
      checkedViernes ? 4 : "",
      checkedSabado ? 5 : "",
    ];

    const diasSeleccionados = values.checked.filter((d) => d !== "");
    if (diasSeleccionados.length === 0) {
      toast.error(VALIDATION_MESSAGES.REQUIRED.DIAS);
      return;
    }

    return guardar({
      editando,
      registrar: registrarProgramacionDetalle,
      modificar: modificarProgramacionDetalle,
      payload: { ...values, idEmpresa: idEmpresaToSend },
      ruta: LISTAR_PROGRAMACION_DETALLE,
      despues: () => {
        resetForm();
        dispatch(resetState());
      },
    });
  };

  return (
    <>
      <Formik
        initialValues={{
          idEmpleado: programacionDetalle?.empleado?.idEmpleado ?? "",
          checked: [],
          idProgramacion: idProgramacionResuelta ?? "",
          idProgramacionDetalle:
            programacionDetalle?.programacionDetalles?.[0]?.idProgramacionDetalle ?? "",
        }}
        enableReinitialize={true}
        onSubmit={(values, { resetForm }) => handleSubmit(values, resetForm)}
        validationSchema={programacionDetalleSchema}
      >
        {({ errors, touched, values, handleChange, setFieldValue }) => {
          return (
            <Form className={CLASE_FORMULARIO}>
              <div className="flex flex-col sm:flex-row gap-4 sm:gap-10">
                <div className="my-3 flex flex-col justify-evenly ">
                  <label htmlFor="rango" className="uppercase text-gray-600 block font-bold">
                    Fechas programadas
                  </label>
                  <span className="flex flex-wrap items-baseline gap-2 sm:gap-4 mt-4">
                    {"Del"}
                    <h3 className="font-bold">{fechasProgramacion?.strFechaInicial}</h3>
                    {"al"}
                    <h3 className="font-bold">{fechasProgramacion?.strFechaFinal}</h3>
                  </span>
                </div>
              </div>

              {isSuper && (
                <div className="my-3">
                  <label htmlFor="idEmpresa" className="uppercase text-gray-600 block font-bold">
                    Empresa
                  </label>
                  <select
                    name="idEmpresa"
                    value={idEmpresaSeleccionada}
                    disabled={editando}
                    onChange={(e) => {
                      const value = e.target.value;
                      setIdEmpresaSeleccionada(value);
                      setFieldValue("idEmpleado", "");
                    }}
                    className="w-full mt-3 p-3 border rounded-xl bg-gray-50 disabled:opacity-60"
                  >
                    <option value="">Selecciona una Empresa</option>
                    {empresas?.map((empresa) => (
                      <option key={empresa.idEmpresa} value={empresa.idEmpresa}>
                        {empresa.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <CampoSelect
                name="idEmpleado"
                label="Médico"
                obligatorio
                disabled={editando}
                opciones={medicos}
                valor="idEmpleado"
                texto={(e) => `${e.apellidoPaterno} ${e.apellidoMaterno}, ${e.nombres}`}
                vacio="Selecciona un médico"
              />

              <div className="my-3   ">
                <label htmlFor="nombre" className="uppercase text-gray-600 block font-bold">
                  Horario
                </label>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 py-4">
                {[
                  ["dia-lunes", "Lunes", checkedLunes, handleChangeLunes, 0],
                  ["dia-martes", "Martes", checkedMartes, handleChangeMartes, 1],
                  ["dia-miercoles", "Miercoles", checkedMiercoles, handleChangeMiercoles, 2],
                  ["dia-jueves", "Jueves", checkedJueves, handleChangeJueves, 3],
                  ["dia-viernes", "Viernes", checkedViernes, handleChangeViernes, 4],
                  ["dia-sabado", "Sabado", checkedSabado, handleChangeSabado, 5],
                ].map(([id, textoDia, marcado, onCambio, indice]) => {
                  const pasado = diaYaPaso(fechasProgramacion?.strFechaInicial, indice);
                  return (
                    <label
                      key={id}
                      className={`inline-flex items-center gap-2 ${pasado ? "text-gray-400" : ""}`}
                    >
                      <Switch id={id} checked={marcado} onChange={onCambio} disabled={pasado} />
                      {textoDia}
                    </label>
                  );
                })}
              </div>

              <BotonGuardar entidad="Programacion" editando={editando} />
            </Form>
          );
        }}
      </Formik>
    </>
  );
};
