import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Form, Formik } from "formik";
import * as Yup from "yup";

import {
  modificarCategoriaMenu,
  registrarCategoriaMenu,
  resetState,
} from "../../slices/categoriaMenuSlice";
import { SWEET_GUARDO, SWEET_MODIFICO, SWEET_SUCESS, SweetCrud } from "../../utils";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { LARGO, orden, textoObligatorio } from "../../utils/reglas";
import { BotonGuardar, CLASE_FORMULARIO, Campo } from "./Campo";

const categoriaMenuSchema = Yup.object().shape({
  nombre: textoObligatorio(VALIDATION_MESSAGES.REQUIRED.NOMBRE, LARGO.NOMBRE_CORTO),
  orden: orden(),
});

const CategoriaMenuForm = ({ categoriaMenu }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [checked] = useState(true);

  const handleOnSubmit = (values, { setSubmitting }) => {
    const payload = { ...values, activo: checked, orden: Number(values.orden) };
    if (!values.idCategoria) {
      dispatch(registrarCategoriaMenu(payload))
        .unwrap()
        .then(() => {
          dispatch(resetState());
          SweetCrud(SWEET_GUARDO, SWEET_SUCESS);
          navigate("/dashboard/listar-categoria-menu");
        })
        .catch((errores) => {
          SweetCrud(
            VALIDATION_MESSAGES.ERROR.TITULO,
            errores.message || VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_GUARDAR,
          );
        });
    } else {
      dispatch(modificarCategoriaMenu(payload))
        .unwrap()
        .then(() => {
          dispatch(resetState());
          SweetCrud(SWEET_MODIFICO, SWEET_SUCESS);
          navigate("/dashboard/listar-categoria-menu");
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
