import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { Formik, Form } from "formik";
import * as Yup from "yup";

import { toast } from "react-toastify";
import { modificarEmpresa, registrarEmpresa, resetState } from "../../slices/empresaSlice";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { useGuardar } from "../../hooks/useGuardar";
import { LARGO, textoObligatorio } from "../../utils/reglas";
import { BotonGuardar, CLASE_FORMULARIO, Campo } from "./Campo";

const empresaSchema = Yup.object().shape({
  nombre: textoObligatorio(VALIDATION_MESSAGES.REQUIRED.NOMBRE, LARGO.NOMBRE),
});

const EmpresaForm = ({ empresa }) => {
  const dispatch = useDispatch();
  const guardar = useGuardar();

  const handleOnSubmit = (values) =>
    guardar({
      editando: Boolean(values.idEmpresa),
      registrar: registrarEmpresa,
      modificar: modificarEmpresa,
      payload: values,
      ruta: "/dashboard/listar-empresa",
      despues: () => dispatch(resetState()),
    });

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
