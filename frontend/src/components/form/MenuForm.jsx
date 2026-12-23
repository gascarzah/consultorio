import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Formik, Form } from "formik";
import * as Yup from "yup";

import { toast } from "react-toastify";
import { modificarMenu, registrarMenu, resetState } from "../../slices/menuSlice";
import { getCategoriasMenu } from "../../slices/categoriaMenuSlice";
import { SWEET_GUARDO, SWEET_MODIFICO, SWEET_SUCESS, SweetCrud } from "../../utils";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { LARGO, orden, textoObligatorio } from "../../utils/reglas";
import { BotonGuardar, CLASE_FORMULARIO, Campo, CampoSelect } from "./Campo";

const menuSchema = Yup.object().shape({
  nombre: textoObligatorio(VALIDATION_MESSAGES.REQUIRED.NOMBRE, LARGO.NOMBRE),
  path: textoObligatorio(VALIDATION_MESSAGES.REQUIRED.PATH, LARGO.DIRECCION),
  idCategoria: Yup.number()
    .typeError(VALIDATION_MESSAGES.FORMAT.CATEGORIA_NUMERICA)
    .required(VALIDATION_MESSAGES.REQUIRED.CATEGORIA),
  orden: orden(),
});

const MenuForm = ({ menu }) => {
  const [checked, setChecked] = useState(true);
  const { categoriasMenu } = useSelector((state) => state.categoriaMenu);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleOnSubmit = (values, { setSubmitting, resetForm }) => {
    const payload = {
      ...values,
      activo: checked,
      idCategoria: Number(values.idCategoria),
      orden: Number(values.orden),
    };
    if (!values.idMenu) {
      dispatch(registrarMenu(payload))
        .unwrap()
        .then(() => {
          dispatch(resetState());
          SweetCrud(SWEET_GUARDO, SWEET_SUCESS);
          navigate("/dashboard/listar-menu");
        })
        .catch((errores) => {
          SweetCrud(
            VALIDATION_MESSAGES.ERROR.TITULO,
            errores.message || VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_GUARDAR,
          );
        });
    } else {
      dispatch(modificarMenu(payload))
        .unwrap()
        .then(() => {
          dispatch(resetState());
          SweetCrud(SWEET_MODIFICO, SWEET_SUCESS);
          navigate("/dashboard/listar-menu");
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

  useEffect(() => {
    if (menu) {
      setChecked(menu.activo);
    }
  }, [menu]);

  useEffect(() => {
    dispatch(getCategoriasMenu());
  }, [dispatch]);

  return (
    <>
      <Formik
        initialValues={{
          idMenu: menu?.idMenu || "",
          nombre: menu?.nombre || "",
          path: menu?.path || "",
          idCategoria: menu?.idCategoria || "",
          orden: menu?.orden ?? "",
        }}
        validationSchema={menuSchema}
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
                placeholder="Nombre del menú"
                maxLength={LARGO.NOMBRE}
              />
              <CampoSelect
                name="idCategoria"
                label="Categoría"
                obligatorio
                opciones={categoriasMenu}
                valor="idCategoria"
                texto="nombre"
              />
              <Campo
                name="orden"
                label="Orden"
                type="number"
                obligatorio
                placeholder="Orden del menú"
              />
              <Campo
                name="path"
                label="Path"
                obligatorio
                placeholder="Ruta del menú (ej: /dashboard)"
                maxLength={LARGO.DIRECCION}
              />
              <BotonGuardar
                entidad="Menú"
                editando={Boolean(menu?.idMenu)}
                enviando={isSubmitting}
              />
            </Form>
          );
        }}
      </Formik>
    </>
  );
};

export default MenuForm;
