import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Formik, Form } from "formik";
import * as Yup from "yup";

import { toast } from "react-toastify";
import { modificarEmpresa, registrarEmpresa, resetState } from "../../slices/empresaSlice";
import { SWEET_GUARDO, SWEET_MODIFICO, SWEET_SUCESS, SweetCrud } from "../../utils";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { LARGO, textoObligatorio } from "../../utils/reglas";
import { BotonGuardar, CLASE_FORMULARIO, Campo } from "./Campo";

const empresaSchema = Yup.object().shape({
  nombre: textoObligatorio(VALIDATION_MESSAGES.REQUIRED.NOMBRE, LARGO.NOMBRE),
});

const EmpresaForm = ({ empresa }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleOnSubmit = (values, { setSubmitting, resetForm }) => {
    if (!values.idEmpresa) {
      dispatch(registrarEmpresa(values))
        .unwrap()
        .then(() => {
          dispatch(resetState());
          SweetCrud(SWEET_GUARDO, SWEET_SUCESS);
          navigate("/dashboard/listar-empresa");
        })
        .catch((errores) => {
          SweetCrud(
            VALIDATION_MESSAGES.ERROR.TITULO,
            errores.message || VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_GUARDAR,
          );
        });
    } else {
      dispatch(modificarEmpresa(values))
        .unwrap()
        .then(() => {
          dispatch(resetState());
          SweetCrud(SWEET_MODIFICO, SWEET_SUCESS);
          navigate("/dashboard/listar-empresa");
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
        initialValues={{ idEmpresa: empresa?.idEmpresa || "", nombre: empresa?.nombre || "" }}
        validationSchema={empresaSchema}
        onSubmit={handleOnSubmit}
        enableReinitialize
      >
        {({ errors, touched, isSubmitting }) => {
          return (
            <Form className={CLASE_FORMULARIO}>
              <Campo
                name="nombre"
                label="Nombre"
                obligatorio
                placeholder="Nombre de la empresa"
                maxLength={LARGO.NOMBRE}
              />
              <BotonGuardar
                entidad="Empresa"
                editando={Boolean(empresa?.idEmpresa)}
                enviando={isSubmitting}
              />
            </Form>
          );
        }}
      </Formik>
    </>
  );
};

export default EmpresaForm;
