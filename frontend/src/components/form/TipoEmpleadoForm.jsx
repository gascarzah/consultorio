import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Formik, Form } from "formik";
import * as Yup from "yup";

import {
  modificarTipoEmpleado,
  registrarTipoEmpleado,
  resetState,
} from "../../slices/tipoEmpleadoSlice";
import { SWEET_GUARDO, SWEET_MODIFICO, SWEET_SUCESS, SweetCrud } from "../../utils";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { LARGO, texto, textoObligatorio } from "../../utils/reglas";
import { BotonGuardar, CLASE_FORMULARIO, Campo } from "./Campo";

const tipoEmpleadoSchema = Yup.object().shape({
  nombre: textoObligatorio(VALIDATION_MESSAGES.REQUIRED.NOMBRE, LARGO.NOMBRE_CORTO),
  descripcion: texto(LARGO.DIRECCION).nullable(),
});

const TipoEmpleadoForm = ({ tipoEmpleado }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleOnSubmit = (values, { setSubmitting }) => {
    const payload = {
      ...values,
      nombre: values.nombre?.trim(),
      descripcion: values.descripcion?.trim() || values.nombre?.trim(),
    };
    if (!values.idTipoEmpleado) {
      dispatch(registrarTipoEmpleado(payload))
        .unwrap()
        .then(() => {
          dispatch(resetState());
          SweetCrud(SWEET_GUARDO, SWEET_SUCESS);
          navigate("/dashboard/listar-tipo-empleado");
        })
        .catch((errores) => {
          SweetCrud(
            VALIDATION_MESSAGES.ERROR.TITULO,
            errores.message || VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_GUARDAR,
          );
        });
    } else {
      dispatch(modificarTipoEmpleado(payload))
        .unwrap()
        .then(() => {
          dispatch(resetState());
          SweetCrud(SWEET_MODIFICO, SWEET_SUCESS);
          navigate("/dashboard/listar-tipo-empleado");
        })
        .catch((errores) => {
          SweetCrud(
            VALIDATION_MESSAGES.ERROR.TITULO,
            errores.message || VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_MODIFICAR,
          );
        });
    }
    setSubmitting(false);
  };

  return (
    <>
      <Formik
        initialValues={{
          idTipoEmpleado: tipoEmpleado?.idTipoEmpleado || "",
          nombre: tipoEmpleado?.nombre || "",
          descripcion: tipoEmpleado?.descripcion || "",
        }}
        validationSchema={tipoEmpleadoSchema}
        onSubmit={handleOnSubmit}
        enableReinitialize
      >
        {({ errors, touched, isSubmitting }) => (
          <Form className={CLASE_FORMULARIO}>
            <Campo
              name="nombre"
              label="Nombre"
              obligatorio
              placeholder="Ej. Médico, Enfermero"
              maxLength={LARGO.NOMBRE_CORTO}
            />
            <Campo
              name="descripcion"
              label="Descripción"
              placeholder="Descripción del tipo de empleado"
              maxLength={LARGO.DIRECCION}
            />

            <div>
              <BotonGuardar
                entidad="Tipo de empleado"
                editando={Boolean(tipoEmpleado?.idTipoEmpleado)}
                enviando={isSubmitting}
              />
            </div>
          </Form>
        )}
      </Formik>
    </>
  );
};

export default TipoEmpleadoForm;
