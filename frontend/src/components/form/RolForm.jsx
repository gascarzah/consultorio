import { useState } from "react";
import { useDispatch } from "react-redux";
import { Formik, Form } from "formik";
import * as Yup from "yup";

import { toast } from "react-toastify";
import { modificarRol, registrarRol, resetState } from "../../slices/rolSlice";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { useGuardar } from "../../hooks/useGuardar";
import { LARGO, textoObligatorio } from "../../utils/reglas";
import { BotonGuardar, CLASE_FORMULARIO, Campo } from "./Campo";

const rolSchema = Yup.object().shape({
  nombre: textoObligatorio(VALIDATION_MESSAGES.REQUIRED.NOMBRE, LARGO.NOMBRE_CORTO),
});

const RolForm = ({ rol }) => {
  const dispatch = useDispatch();
  const guardar = useGuardar();

  const handleOnSubmit = (values) =>
    guardar({
      editando: Boolean(values.idRol),
      registrar: registrarRol,
      modificar: modificarRol,
      payload: values,
      ruta: "/dashboard/listar-rol",
      despues: () => dispatch(resetState()),
    });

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
