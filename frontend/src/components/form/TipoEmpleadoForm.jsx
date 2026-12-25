import { useState } from "react";
import { useDispatch } from "react-redux";
import { Formik, Form } from "formik";
import * as Yup from "yup";

import {
  modificarTipoEmpleado,
  registrarTipoEmpleado,
  resetState,
} from "../../slices/tipoEmpleadoSlice";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { useGuardar } from "../../hooks/useGuardar";
import { LARGO, texto, textoObligatorio } from "../../utils/reglas";
import { BotonGuardar, CLASE_FORMULARIO, Campo } from "./Campo";

const tipoEmpleadoSchema = Yup.object().shape({
  nombre: textoObligatorio(VALIDATION_MESSAGES.REQUIRED.NOMBRE, LARGO.NOMBRE_CORTO),
  descripcion: texto(LARGO.DIRECCION).nullable(),
});

const TipoEmpleadoForm = ({ tipoEmpleado }) => {
  const dispatch = useDispatch();
  const guardar = useGuardar();

  const handleOnSubmit = (values) =>
    guardar({
      editando: Boolean(values.idTipoEmpleado),
      registrar: registrarTipoEmpleado,
      modificar: modificarTipoEmpleado,
      payload: {
        ...values,
        nombre: values.nombre?.trim(),
        descripcion: values.descripcion?.trim() || values.nombre?.trim(),
      },
      ruta: "/dashboard/listar-tipo-empleado",
      despues: () => dispatch(resetState()),
    });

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
