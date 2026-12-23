import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import * as Yup from "yup";
import { Formik, Form } from "formik";
import { getRoles } from "../../slices/rolSlice";
import { getEmpleadosPaginado, getEmpleadosPorEmpresa } from "../../slices/empleadoSlice";
import { getEmpresas } from "../../slices/empresaSlice";
import { getUsuario, modificarUsuario, registrarUsuario } from "../../slices/usuarioSlice";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { SWEET_GUARDO, SWEET_MODIFICO, SWEET_SUCESS, SweetCrud } from "../../utils";
import { LARGO, email as reglaEmail, seleccion } from "../../utils/reglas";
import { BotonGuardar, Campo, CampoEmpresa, CampoSelect } from "./Campo";

const nombreEmpleado = (e) => {
  const tipo = e.tipoEmpleadoNombre || e.tipoEmpleado?.nombre;
  return `${e.apellidoPaterno} ${e.apellidoMaterno}, ${e.nombres}${tipo ? ` (${tipo})` : ""}`;
};

const buildUsuarioSchema = (isSuper) =>
  Yup.object().shape({
    email: reglaEmail({ obligatorio: true, max: LARGO.EMAIL_USUARIO }),
    idEmpresa: isSuper ? seleccion(VALIDATION_MESSAGES.REQUIRED.EMPRESA) : Yup.string().nullable(),
    idRol: seleccion(VALIDATION_MESSAGES.REQUIRED.ROL),
    idEmpleado: seleccion(VALIDATION_MESSAGES.REQUIRED.EMPLEADO),
  });

const UsuarioForm = ({ usuario }) => {
  const { roles } = useSelector((state) => state.rol);
  const { empleados } = useSelector((state) => state.empleado);
  const { empresas } = useSelector((state) => state.empresa);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.usuario);
  const { email, rol } = useSelector((state) => state.auth);
  const isSuper = String(rol?.nombre || "").toUpperCase() === "SUPER";

  useEffect(() => {
    dispatch(getRoles());
  }, [dispatch]);

  useEffect(() => {
    if (isSuper) {
      dispatch(getEmpresas());
    }
  }, [dispatch, isSuper]);

  useEffect(() => {
    if (email) {
      dispatch(getUsuario(email));
    }
  }, [dispatch, email]);

  useEffect(() => {
    if (isSuper) {
      dispatch(getEmpleadosPaginado({ page: 0, size: 1000 }));
      return;
    }
    if (user?.idEmpresa) {
      dispatch(getEmpleadosPorEmpresa(user.idEmpresa));
    }
  }, [dispatch, user?.idEmpresa, isSuper]);

  const handleOnSubmit = (values) => {
    const idEmpresaToSend = isSuper
      ? Number(values.idEmpresa)
      : Number(user?.idEmpresa || values.idEmpresa);
    if (!idEmpresaToSend) {
      SweetCrud(VALIDATION_MESSAGES.ERROR.TITULO, VALIDATION_MESSAGES.ERROR.EMPRESA_NO_DETERMINADA);
      return;
    }
    const request = {
      idUsuario: usuario?.idUsuario || undefined,
      email: values.email,
      idEmpresa: idEmpresaToSend,
      idRol: Number(values.idRol),
      idEmpleado: Number(values.idEmpleado),
    };

    const action = usuario?.idUsuario ? modificarUsuario(request) : registrarUsuario(request);
    dispatch(action)
      .unwrap()
      .then((data) => {
        if (!usuario?.idUsuario && data?.passwordTemporal) {
          SweetCrud(
            "Usuario creado",
            "success",
            `Contraseña temporal: ${data.passwordTemporal}. Entréguesela al usuario; no se volverá a mostrar.`,
          );
        } else {
          SweetCrud(usuario?.idUsuario ? SWEET_MODIFICO : SWEET_GUARDO, SWEET_SUCESS);
        }
        navigate("/dashboard/listar-usuario");
      })
      .catch((error_) => {
        const message = typeof error_ === "string" ? error_ : error_?.message;
        SweetCrud(
          VALIDATION_MESSAGES.ERROR.TITULO,
          message || VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_GUARDAR,
        );
      });
  };

  return (
    <Formik
      initialValues={{
        email: String(usuario?.email ?? ""),
        idEmpresa: String(
          usuario?.empleado?.empresa?.idEmpresa ?? (isSuper ? "" : (user?.idEmpresa ?? "")),
        ),
        idRol: String(usuario?.idRol ?? usuario?.roles?.[0]?.idRol ?? ""),
        idEmpleado: String(usuario?.idEmpleado ?? usuario?.empleado?.idEmpleado ?? ""),
      }}
      validationSchema={buildUsuarioSchema(isSuper)}
      onSubmit={handleOnSubmit}
      enableReinitialize
    >
      {({ setFieldValue }) => (
        <Form className="my-10 bg-white shadow rounded p-10">
          <Campo
            name="email"
            label="Email"
            type="email"
            obligatorio
            placeholder="correo@dominio.com"
            maxLength={LARGO.EMAIL_USUARIO}
          />

          {isSuper && (
            <CampoEmpresa
              empresas={empresas}
              onChange={(e) => {
                const selectedEmpresa = e.target.value;
                setFieldValue("idEmpresa", selectedEmpresa);
                if (selectedEmpresa) {
                  dispatch(getEmpleadosPorEmpresa(Number(selectedEmpresa)));
                  setFieldValue("idEmpleado", "");
                }
              }}
            />
          )}

          <CampoSelect
            name="idEmpleado"
            label="Empleado"
            obligatorio
            disabled={Boolean(usuario?.idUsuario)}
            opciones={Array.isArray(empleados) ? empleados : []}
            valor="idEmpleado"
            texto={nombreEmpleado}
            vacio="Selecciona un empleado"
          />

          <CampoSelect
            name="idRol"
            label="Rol"
            obligatorio
            className="my-5"
            opciones={roles}
            valor="idRol"
            texto="nombre"
            vacio="Selecciona un rol"
          />

          <BotonGuardar entidad="Usuario" editando={Boolean(usuario?.idUsuario)} />
        </Form>
      )}
    </Formik>
  );
};

export default UsuarioForm;
