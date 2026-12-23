import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Formik, Form } from "formik";
import * as Yup from "yup";

import { toast } from "react-toastify";
import { modificarRol, registrarRol, resetState } from "../../slices/rolSlice";
import { SWEET_GUARDO, SWEET_MODIFICO, SWEET_SUCESS, SweetCrud } from "../../utils";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { LARGO, textoObligatorio } from "../../utils/reglas";
import { BotonGuardar, CLASE_FORMULARIO, Campo } from "./Campo";

const rolSchema = Yup.object().shape({
  nombre: textoObligatorio(VALIDATION_MESSAGES.REQUIRED.NOMBRE, LARGO.NOMBRE_CORTO),
});

const RolForm = ({ rol }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleOnSubmit = (values, { setSubmitting, resetForm }) => {
    if (!values.idRol) {
      dispatch(registrarRol(values))
        .unwrap()
        .then(() => {
          dispatch(resetState());
          SweetCrud(SWEET_GUARDO, SWEET_SUCESS);
          navigate("/dashboard/listar-rol");
        })
        .catch((errores) => {
          SweetCrud(
            VALIDATION_MESSAGES.ERROR.TITULO,
            errores.message || VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_GUARDAR,
          );
        });
    } else {
      dispatch(modificarRol(values))
        .unwrap()
        .then(() => {
          dispatch(resetState());
          SweetCrud(SWEET_MODIFICO, SWEET_SUCESS);
          navigate("/dashboard/listar-rol");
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
        initialValues={{ idRol: rol?.idRol || "", nombre: rol?.nombre || "" }}
        validationSchema={rolSchema}
        onSubmit={handleOnSubmit}
        enableReinitialize
      >
        {({ errors, touched, isSubmitting }) => (
          <Form className={CLASE_FORMULARIO}>
            <Campo
              name="nombre"
              label="Nombre"
              obligatorio
              placeholder="Nombre del rol"
              maxLength={LARGO.NOMBRE_CORTO}
            />

            <div>
              <BotonGuardar entidad="Rol" editando={Boolean(rol?.idRol)} enviando={isSubmitting} />
            </div>
          </Form>
        )}
      </Formik>
    </>
  );
};

export default RolForm;
