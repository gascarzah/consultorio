import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Formik, Form } from "formik";
import * as Yup from "yup";
import { modificarHorario, registrarHorario, resetState } from "../../slices/horarioSlice";
import { getEmpresas } from "../../slices/empresaSlice";
import { LISTAR_HORARIO, SweetCrud, SWEET_GUARDO, SWEET_MODIFICO, SWEET_SUCESS } from "../../utils";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { rangoHorario, seleccion } from "../../utils/reglas";
import { BotonGuardar, CLASE_FORMULARIO, Campo, CampoEmpresa } from "../form/Campo";

export const HorarioForm = ({ horario }) => {
  const { user } = useSelector((state) => state.usuario);
  const { rol } = useSelector((state) => state.auth);
  const { empresas } = useSelector((state) => state.empresa);
  const isSuper = String(rol?.nombre || "").toUpperCase() === "SUPER";

  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    if (isSuper) {
      dispatch(getEmpresas());
    }
  }, [dispatch, isSuper]);

  const handleSubmit = (values, resetForm) => {
    const idEmpresaToSend = isSuper
      ? Number(values.idEmpresa)
      : Number(user?.idEmpresa || horario?.idEmpresa || values.idEmpresa);

    if (!idEmpresaToSend) {
      SweetCrud(VALIDATION_MESSAGES.ERROR.TITULO, VALIDATION_MESSAGES.ERROR.EMPRESA_NO_DETERMINADA);
      return;
    }

    const payload = { ...values, idEmpresa: idEmpresaToSend };

    if (!values.idHorario) {
      dispatch(registrarHorario(payload))
        .unwrap()
        .then(() => {
          SweetCrud(SWEET_GUARDO, SWEET_SUCESS);
          dispatch(resetState());
          navigate(LISTAR_HORARIO);
        })
        .catch((errores) => {
          SweetCrud(
            VALIDATION_MESSAGES.ERROR.TITULO,
            errores.message || VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_PROCESAR,
          );
        });
    } else {
      dispatch(modificarHorario(payload))
        .unwrap()
        .then(() => {
          SweetCrud(SWEET_MODIFICO, SWEET_SUCESS);
          dispatch(resetState());
          navigate(LISTAR_HORARIO);
        })
        .catch((errores) => {
          SweetCrud(
            VALIDATION_MESSAGES.ERROR.TITULO,
            errores.message || VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_PROCESAR,
          );
        });
    }
  };

  return (
    <>
      <Formik
        initialValues={{
          idHorario: horario?.idHorario,
          descripcion: horario?.descripcion || "",
          idEmpresa: String(horario?.idEmpresa ?? (isSuper ? "" : (user?.idEmpresa ?? ""))),
        }}
        enableReinitialize={true}
        onSubmit={(values, { resetForm }) => {
          handleSubmit(values, resetForm);
          //resetForm();
        }}
        validationSchema={Yup.object().shape({
          descripcion: rangoHorario(VALIDATION_MESSAGES.REQUIRED.DESCRIPCION_HORARIO),
          idEmpresa: isSuper
            ? seleccion(VALIDATION_MESSAGES.REQUIRED.EMPRESA)
            : Yup.string().nullable(),
        })}
      >
        {({ errors, touched, values, handleChange }) => {
          return (
            <Form className={CLASE_FORMULARIO}>
              {isSuper && <CampoEmpresa empresas={empresas} />}
              <Campo
                name="descripcion"
                label="Horario"
                obligatorio
                placeholder="08:00 - 08:30"
                maxLength={20}
              />

              <BotonGuardar entidad="Horario" editando={Boolean(horario?.idHorario)} />
            </Form>
          );
        }}
      </Formik>
    </>
  );
};
