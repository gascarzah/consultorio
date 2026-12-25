import { useState } from "react";
import { useDispatch } from "react-redux";
import { Form, Formik } from "formik";
import * as Yup from "yup";

import {
  modificarCategoriaMenu,
  registrarCategoriaMenu,
  resetState,
} from "../../slices/categoriaMenuSlice";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { useGuardar } from "../../hooks/useGuardar";
import { LARGO, orden, textoObligatorio } from "../../utils/reglas";
import { BotonGuardar, CLASE_FORMULARIO, Campo } from "./Campo";

const categoriaMenuSchema = Yup.object().shape({
  nombre: textoObligatorio(VALIDATION_MESSAGES.REQUIRED.NOMBRE, LARGO.NOMBRE_CORTO),
  orden: orden(),
});

const CategoriaMenuForm = ({ categoriaMenu }) => {
  const dispatch = useDispatch();
  const guardar = useGuardar();
  const [checked] = useState(true);

  const handleOnSubmit = (values) =>
    guardar({
      editando: Boolean(values.idCategoria),
      registrar: registrarCategoriaMenu,
      modificar: modificarCategoriaMenu,
      payload: { ...values, activo: checked, orden: Number(values.orden) },
      ruta: "/dashboard/listar-categoria-menu",
      despues: () => dispatch(resetState()),
    });

  return (
    <Formik
      initialValues={{
        idCategoria: categoriaMenu?.idCategoria || "",
        nombre: categoriaMenu?.nombre || "",
        orden: categoriaMenu?.orden ?? "",
      }}
      validationSchema={categoriaMenuSchema}
      onSubmit={handleOnSubmit}
      enableReinitialize
    >
      {({ isSubmitting }) => (
        <Form className={CLASE_FORMULARIO}>
          <Campo
            name="nombre"
            label="Nombre"
            obligatorio
            placeholder="Nombre de la categoría"
            maxLength={LARGO.NOMBRE_CORTO}
          />
          <Campo name="orden" label="Orden" type="number" obligatorio placeholder="Orden visual" />

          <BotonGuardar
            entidad="Categoría"
            editando={Boolean(categoriaMenu?.idCategoria)}
            enviando={isSubmitting}
          />
        </Form>
      )}
    </Formik>
  );
};

export default CategoriaMenuForm;
