import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Formik, Form } from "formik";
import * as Yup from "yup";

import DatePicker from "react-datepicker";

import { registerLocale, setDefaultLocale } from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import { es } from "date-fns/locale";
import { useDispatch, useSelector } from "react-redux";
import { modificarProgramacion, registrarProgramacion } from "../../slices/programacionSlice";
import { getEmpresas } from "../../slices/empresaSlice";
import { LISTAR_PROGRAMACION } from "../../utils";
import { toast } from "react-toastify";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { useGuardar } from "../../hooks/useGuardar";
import { aISO } from "../../utils/fecha";
import { BotonGuardar, CLASE_FORMULARIO, CampoEmpresa, CampoFechaFormik } from "../form/Campo";

// Register the Spanish locale
registerLocale("es", es);

const buildProgramacionSchema = (isSuper) =>
  Yup.object().shape({
    fechaInicial: Yup.date().required(VALIDATION_MESSAGES.REQUIRED.FECHA_INICIAL),
    fechaFinal: Yup.date()
      .required(VALIDATION_MESSAGES.REQUIRED.FECHA_FINAL)
      .min(Yup.ref("fechaInicial"), VALIDATION_MESSAGES.FORMAT.FECHA_FINAL_POSTERIOR),
    idEmpresa: isSuper
      ? Yup.string().required(VALIDATION_MESSAGES.REQUIRED.EMPRESA)
      : Yup.string().nullable(),
  });

export const ProgramacionForm = ({ programacion }) => {
  const { user } = useSelector((state) => state.usuario);
  const { rol } = useSelector((state) => state.auth);
  const { empresas } = useSelector((state) => state.empresa);
  const isSuper = String(rol?.nombre || "").toUpperCase() === "SUPER";
  const [monday, setMonday] = useState();
  const [saturday, setSaturday] = useState();
  const [sunday, setSunday] = useState();

  const dispatch = useDispatch();
  const guardar = useGuardar();
  useEffect(() => {
    getMondayOfCurrentWeek();
    // getSaturdayOfCurrentWeek();
    getSundayOfCurrentWeek();
  }, []);

  useEffect(() => {
    if (isSuper) {
      dispatch(getEmpresas());
    }
  }, [dispatch, isSuper]);

  const handleSubmit = (values) => {
    const idEmpresaToSend = isSuper
      ? Number(values.idEmpresa)
      : Number(user?.idEmpresa || values.idEmpresa);

    if (!idEmpresaToSend) {
      toast.error(VALIDATION_MESSAGES.ERROR.EMPRESA_USUARIO);
      return;
    }

    return guardar({
      editando: Boolean(values.idProgramacion),
      registrar: registrarProgramacion,
      modificar: modificarProgramacion,
      payload: { ...values, idEmpresa: idEmpresaToSend },
      ruta: LISTAR_PROGRAMACION,
    });
  };

  const getMondayOfCurrentWeek = () => {
    const today = new Date();
    const first = today.getDate() - today.getDay() + 1;
    const monday = new Date(today.setDate(first));
    setMonday(monday);
  };

  const getSundayOfCurrentWeek = () => {
    const today = new Date();
    const first = today.getDate() - today.getDay() + 1;
    const sixth = first + 6;
    const sunday = new Date(today.setDate(sixth));
    setSunday(sunday);
  };

  return (
    <>
      <Formik
        initialValues={{
          idProgramacion: programacion?.idProgramacion || null,
          idEmpresa: String(programacion?.idEmpresa ?? (isSuper ? "" : (user?.idEmpresa ?? ""))),
          fechaInicial: programacion?.fechaInicial
            ? String(programacion.fechaInicial).split("T")[0]
            : monday
              ? aISO(monday)
              : "",
          fechaFinal: programacion?.fechaFinal
            ? String(programacion.fechaFinal).split("T")[0]
            : sunday
              ? aISO(sunday)
              : "",
        }}
        validationSchema={buildProgramacionSchema(isSuper)}
        onSubmit={handleSubmit}
        enableReinitialize
      >
        {({ errors, touched }) => (
          <Form className={CLASE_FORMULARIO}>
            {isSuper && <CampoEmpresa empresas={empresas} />}
            <CampoFechaFormik name="fechaInicial" label="Fecha inicial" obligatorio />
            <CampoFechaFormik name="fechaFinal" label="Fecha final" obligatorio />
            <BotonGuardar entidad="Programación" editando={Boolean(programacion?.idProgramacion)} />
          </Form>
        )}
      </Formik>
    </>
  );
};
