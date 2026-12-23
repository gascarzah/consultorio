import { useEffect } from "react";
import { Formik, Form, ErrorMessage } from "formik";
import * as Yup from "yup";
import {
  LISTAR_HISTORIA_CLINICA,
  SWEET_GUARDO,
  SWEET_MODIFICO,
  SWEET_SUCESS,
  SweetCrud,
} from "../../utils";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  getHistoriaClinicasPaginado,
  modificarHistoriaClinica,
  registrarHistoriaClinica,
} from "../../slices/historiaClinicaSlice";
import { getUsuario } from "../../slices/usuarioSlice";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { VoiceDictationField } from "../VoiceDictationField";
import { BotonGuardar, Campo, CampoSelect, CamposNombrePersona } from "../form/Campo";
import {
  LARGO,
  documentoSegunTipo,
  email,
  nombrePersona,
  seleccion,
  telefono,
  texto,
} from "../../utils/reglas";
import { toast } from "react-toastify";

const TIPO_DOCUMENTO_OPTIONS = [
  { value: "DNI", label: "DNI" },
  { value: "CE", label: "Carnet de extranjería" },
  { value: "PASAPORTE", label: "Pasaporte" },
];

const historiaclinicaSchema = Yup.object().shape({
  tipoDocumento: seleccion(VALIDATION_MESSAGES.REQUIRED.TIPO_DOCUMENTO),
  numeroDocumento: documentoSegunTipo(),
  nombres: nombrePersona(VALIDATION_MESSAGES.REQUIRED.NOMBRE_HISTORIA_CLINICA),
  apellidoPaterno: nombrePersona(VALIDATION_MESSAGES.REQUIRED.APELLIDO_PATERNO),
  apellidoMaterno: nombrePersona(null, { obligatorio: false }),
  celular: telefono({ obligatorio: true }),
  telefono: telefono(),
  email: email(),
  direccion: texto(LARGO.DIRECCION),
  alergia: texto(LARGO.TEXTO_CLINICO),
  ectoscopia: texto(LARGO.TEXTO_CLINICO),
});

const CLINICAL_VOICE_FIELDS = [
  { name: "alergia", label: "Alergias", rows: 3 },
  { name: "antecedentesMedicos", label: "Antecedentes Médicos", rows: 3 },
  { name: "ectoscopia", label: "Ectoscopia", rows: 3 },
  { name: "motivo", label: "Motivo", rows: 4, colSpan: true },
];

const emptyValues = {
  idHistoriaClinica: "",
  tipoDocumento: "DNI",
  numeroDocumento: "",
  nombres: "",
  apellidoPaterno: "",
  apellidoMaterno: "",
  celular: "",
  telefono: "",
  email: "",
  direccion: "",
  alergia: "",
  antecedentesMedicos: "",
  ectoscopia: "",
  motivo: "",
};

const mapHistoriaToValues = (hc) => ({
  idHistoriaClinica: hc?.idHistoriaClinica || "",
  tipoDocumento: hc?.tipoDocumento || "DNI",
  numeroDocumento: hc?.numeroDocumento || "",
  nombres: hc?.nombres || "",
  apellidoPaterno: hc?.apellidoPaterno || "",
  apellidoMaterno: hc?.apellidoMaterno || "",
  celular: hc?.celular || "",
  telefono: hc?.telefono || "",
  email: hc?.email || "",
  direccion: hc?.direccion || "",
  alergia: hc?.alergia || "",
  antecedentesMedicos: hc?.antecedentesMedicos || "",
  ectoscopia: hc?.ectoscopia || "",
  motivo: hc?.motivo || "",
});

export const HistoriaClinicaForm = ({ historiaclinica, handleGetHistoriaClinica }) => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const idEmpresa = useSelector((state) => state.usuario.user?.idEmpresa);
  const email = useSelector((state) => state.auth.email);

  useEffect(() => {
    if (email && !idEmpresa) {
      dispatch(getUsuario(email));
    }
  }, [dispatch, email, idEmpresa]);

  const fillFromHistoria = (setValues, hc) => {
    if (!hc) return;
    setValues(mapHistoriaToValues(hc));
  };

  const buscarPorDocumento = async (numeroDocumento, setValues) => {
    const doc = (numeroDocumento || "").trim();
    if (!doc) {
      toast.warn(VALIDATION_MESSAGES.ERROR.DOCUMENTO_BUSCAR);
      return;
    }

    if (typeof handleGetHistoriaClinica === "function") {
      handleGetHistoriaClinica(doc);
      return;
    }

    try {
      const page = await dispatch(
        getHistoriaClinicasPaginado({ page: 0, size: 5, search: doc }),
      ).unwrap();
      const match = page?.content?.find((h) => h.numeroDocumento === doc) || page?.content?.[0];
      if (!match) {
        toast.info(VALIDATION_MESSAGES.ERROR.HISTORIA_NO_ENCONTRADA);
        return;
      }
      fillFromHistoria(setValues, match);
      toast.success(VALIDATION_MESSAGES.SUCCESS.HISTORIA_CARGADA);
    } catch (error) {
      toast.error(error?.message || VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_BUSCAR);
    }
  };

  const handleSubmit = async (values) => {
    const isEditing = values?.idHistoriaClinica && values.idHistoriaClinica !== "";
    const action = isEditing ? modificarHistoriaClinica : registrarHistoriaClinica;
    if (!isEditing && !idEmpresa) {
      SweetCrud(VALIDATION_MESSAGES.ERROR.TITULO, VALIDATION_MESSAGES.ERROR.EMPRESA_NO_DETERMINADA);
      return;
    }
    const payload = isEditing ? values : { ...values, idEmpresa };

    try {
      await dispatch(action(payload)).unwrap();
      SweetCrud(isEditing ? SWEET_MODIFICO : SWEET_GUARDO, SWEET_SUCESS);
      navigate(LISTAR_HISTORIA_CLINICA);
    } catch (error) {
      const msg =
        typeof error === "string"
          ? error
          : error?.message || VALIDATION_MESSAGES.ERROR.NO_SE_PUDO_GUARDAR;
      SweetCrud(VALIDATION_MESSAGES.ERROR.TITULO, msg);
    }
  };

  return (
    <Formik
      initialValues={{ ...emptyValues, ...mapHistoriaToValues(historiaclinica) }}
      enableReinitialize
      onSubmit={(values) => handleSubmit(values)}
      validationSchema={historiaclinicaSchema}
    >
      {({ values, setFieldValue, setValues }) => (
        <Form className="bg-white shadow-sm border border-gray-200 rounded-lg p-6 md:p-8 w-full">
          <p className="text-sm text-gray-500 mb-6">
            Obligatorios: tipo y número de documento, nombres, apellido paterno y celular. Puede
            dictar por voz los campos clínicos.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {values.idHistoriaClinica ? (
              <Campo name="idHistoriaClinica" label="Historia clínica" disabled />
            ) : null}

            <CampoSelect
              name="tipoDocumento"
              label="Tipo de documento"
              obligatorio
              opciones={TIPO_DOCUMENTO_OPTIONS}
              valor="value"
              texto="label"
              vacio={null}
            />

            <Campo
              name="numeroDocumento"
              label="Número de documento"
              obligatorio
              maxLength={LARGO.DOCUMENTO}
              accion={
                <button
                  type="button"
                  onClick={() => buscarPorDocumento(values.numeroDocumento, setValues)}
                  title="Buscar por documento"
                  aria-label="Buscar por documento"
                  className="mt-3"
                >
                  🔍
                </button>
              }
            />

            <CamposNombrePersona />
            <Campo
              name="celular"
              label="Celular"
              type="tel"
              obligatorio
              maxLength={LARGO.TELEFONO}
            />
            <Campo name="telefono" label="Teléfono" type="tel" maxLength={LARGO.TELEFONO} />
            <Campo name="email" label="Email" type="email" maxLength={LARGO.EMAIL} />
            <Campo name="direccion" label="Dirección" maxLength={LARGO.DIRECCION} />

            {CLINICAL_VOICE_FIELDS.map(({ name, label, rows, colSpan }) => (
              <div key={name} className={`my-3 ${colSpan ? "md:col-span-2" : ""}`}>
                <VoiceDictationField
                  id={name}
                  label={label}
                  rows={rows}
                  value={values[name] || ""}
                  onChange={(text) => setFieldValue(name, text)}
                  placeholder={`Dicte o escriba ${label.toLowerCase()}…`}
                />
                <ErrorMessage name={name} component="div" className="text-red-500 text-sm mt-1" />
              </div>
            ))}
          </div>
          <div className="mt-5">
            <BotonGuardar entidad="historia clínica" editando={Boolean(values.idHistoriaClinica)} />
          </div>
        </Form>
      )}
    </Formik>
  );
};
