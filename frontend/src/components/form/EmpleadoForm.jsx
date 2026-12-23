import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Formik, Form } from "formik";
import * as Yup from "yup";

import { registrarEmpleado, modificarEmpleado } from "../../slices/empleadoSlice";
import { getTipoEmpleados } from "../../slices/tipoEmpleadoSlice";
import { getEmpresas } from "../../slices/empresaSlice";
import { getUsuario } from "../../slices/usuarioSlice";
import { resetState } from "../../slices/rolMenuSlice";
import { LISTAR_EMPLEADO } from "../../utils";
import { SWEET_GUARDO, SWEET_MODIFICO, SWEET_SUCESS, SweetCrud } from "../../utils";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { LARGO, dni, nombrePersona, seleccion, textoObligatorio } from "../../utils/reglas";
import {
  BotonGuardar,
  CLASE_FORMULARIO,
  Campo,
  CampoEmpresa,
  CampoSelect,
  CamposNombrePersona,
} from "./Campo";

const buildEmpleadoSchema = (isSuper) =>
  Yup.object().shape({
    nombres: nombrePersona(VALIDATION_MESSAGES.REQUIRED.NOMBRE_EMPLEADO),
    apellidoPaterno: nombrePersona(VALIDATION_MESSAGES.REQUIRED.APELLIDO_PATERNO),
    apellidoMaterno: nombrePersona(VALIDATION_MESSAGES.REQUIRED.APELLIDO_MATERNO),
    numeroDocumento: dni(),
    direccion: textoObligatorio(VALIDATION_MESSAGES.REQUIRED.DIRECCION, LARGO.DIRECCION),
    idTipoEmpleado: seleccion(VALIDATION_MESSAGES.REQUIRED.TIPO_EMPLEADO),
    idEmpresa: isSuper ? seleccion(VALIDATION_MESSAGES.REQUIRED.EMPRESA) : Yup.string().nullable(),
  });

function EmpleadoFormInner({
  errors,
  touched,
  values,
  setFieldValue,
  tipoEmpleados,
  empresas,
  handleSubmit,
  empleado,
  isSuper,
}) {
  return (
    <Form className={CLASE_FORMULARIO}>
      <CamposNombrePersona apellidoMaternoObligatorio />

      <Campo
        name="numeroDocumento"
        label="Número de documento"
        obligatorio
        inputMode="numeric"
        maxLength={8}
        disabled={Boolean(empleado?.idEmpleado)}
      />

      <Campo name="direccion" label="Dirección" obligatorio maxLength={LARGO.DIRECCION} />

      <CampoSelect
        name="idTipoEmpleado"
        label="Tipo de empleado"
        obligatorio
        opciones={tipoEmpleados?.filter(
          (tipo, index, list) =>
            tipo?.idTipoEmpleado != null &&
            list.findIndex((item) => item.idTipoEmpleado === tipo.idTipoEmpleado) === index,
        )}
        valor="idTipoEmpleado"
        texto={(tipo) => tipo.nombre || tipo.descripcion}
        vacio="Selecciona un tipo de empleado"
      />

      {isSuper && <CampoEmpresa empresas={empresas} />}

      <BotonGuardar entidad="Empleado" editando={Boolean(empleado?.idEmpleado)} />
    </Form>
  );
}

export const EmpleadoForm = ({ empleado }) => {
  const { empresas } = useSelector((state) => state.empresa);
  const { tipoEmpleados } = useSelector((state) => state.tipoEmpleado);
  const { user } = useSelector((state) => state.usuario);
  const { email, rol } = useSelector((state) => state.auth);
  const isSuper = String(rol?.nombre || "").toUpperCase() === "SUPER";

  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    dispatch(resetState());
    dispatch(getTipoEmpleados());
    if (isSuper) {
      dispatch(getEmpresas());
    }
  }, [dispatch, isSuper]);

  useEffect(() => {
    if (email) {
      dispatch(getUsuario(email));
    }
  }, [dispatch, email]);

  const handleSubmit = (values, resetForm) => {
    const idEmpresaToSend = isSuper
      ? Number(values.idEmpresa)
      : Number(user?.idEmpresa || values.idEmpresa);
    if (!idEmpresaToSend) {
      SweetCrud(VALIDATION_MESSAGES.ERROR.TITULO, VALIDATION_MESSAGES.ERROR.EMPRESA_NO_DETERMINADA);
      return;
    }
    const payload = {
      ...values,
      idEmpresa: idEmpresaToSend,
    };

    if (!values.idEmpleado) {
      dispatch(registrarEmpleado(payload))
        .unwrap()
        .then(() => {
          SweetCrud(SWEET_GUARDO, SWEET_SUCESS);
          dispatch(resetState());
          navigate(LISTAR_EMPLEADO);
        })
        .catch((errores) => {
          SweetCrud(
            VALIDATION_MESSAGES.ERROR.TITULO,
            errores.message || VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_GUARDAR,
          );
        });
    } else {
      dispatch(modificarEmpleado(payload))
        .unwrap()
        .then(() => {
          dispatch(resetState());
          SweetCrud(SWEET_MODIFICO, SWEET_SUCESS);
          navigate(LISTAR_EMPLEADO);
        })
        .catch((errores) => {
          SweetCrud(
            VALIDATION_MESSAGES.ERROR.TITULO,
            errores.message || VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_MODIFICAR,
          );
        });
    }
  };

  return (
    <>
      <Formik
        initialValues={{
          idEmpleado: empleado?.idEmpleado || "",
          nombres: empleado?.nombres || "",
          apellidoPaterno: empleado?.apellidoPaterno || "",
          apellidoMaterno: empleado?.apellidoMaterno || "",
          numeroDocumento: empleado?.numeroDocumento || "",
          direccion: empleado?.direccion || "",
          idTipoEmpleado: empleado?.idTipoEmpleado || empleado?.tipoEmpleado?.idTipoEmpleado || "",
          idEmpresa: empleado?.idEmpresa || empleado?.empresa?.idEmpresa || user?.idEmpresa || "",
        }}
        enableReinitialize={true}
        onSubmit={(values, { resetForm }) => {
          handleSubmit(values, resetForm);
        }}
        validationSchema={buildEmpleadoSchema(isSuper)}
      >
        {(formikProps) => (
          <EmpleadoFormInner
            {...formikProps}
            tipoEmpleados={tipoEmpleados}
            empresas={empresas}
            handleSubmit={handleSubmit}
            empleado={empleado}
            isSuper={isSuper}
          />
        )}
      </Formik>
    </>
  );
};
