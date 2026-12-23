import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Formik, Field, Form } from "formik";
import { Dialog } from "primereact/dialog";
import * as Yup from "yup";
import { toast } from "react-toastify";
import dayjs from "dayjs";
import { Pagination, AtencionDetalleModal, VoiceDictationField } from "../../components";
import { getCita, getHistorialCitas, editarCita } from "../../slices/citaSlice";
import { modificarHistoriaClinica } from "../../slices/historiaClinicaSlice";
import { ITEMS_POR_PAGINA } from "../../utils";
import { LARGO, textoObligatorio } from "../../utils/reglas";
import { Odontograma } from "../../components/Odontograma/Odontograma";
import {
  downloadConsultaInformeDocx,
  nombreMedicoDeCita,
} from "../../utils/downloadConsultaInformeDocx";

const buildHistoriaClinicaPayload = (hc, { motivo, diagnostico, informe }) => {
  if (!hc?.idHistoriaClinica) return null;

  const motivoParts = [motivo?.trim() || hc.motivo || ""].filter(Boolean);
  if (informe?.trim()) {
    motivoParts.push(`Informe de consulta:\n${informe.trim()}`);
  }

  let antecedentes = hc.antecedentesMedicos || "";
  if (diagnostico?.trim()) {
    const dxLine = `Diagnóstico: ${diagnostico.trim()}`;
    antecedentes = antecedentes ? `${antecedentes}\n${dxLine}` : dxLine;
  }

  return {
    idHistoriaClinica: hc.idHistoriaClinica,
    idEmpresa: hc.empresa?.idEmpresa ?? hc.idEmpresa,
    nombres: hc.nombres,
    apellidoPaterno: hc.apellidoPaterno,
    apellidoMaterno: hc.apellidoMaterno,
    tipoDocumento: hc.tipoDocumento,
    numeroDocumento: hc.numeroDocumento,
    email: hc.email,
    direccion: hc.direccion,
    telefono: hc.telefono,
    celular: hc.celular,
    alergia: hc.alergia,
    ectoscopia: hc.ectoscopia,
    motivo: motivoParts.join("\n\n"),
    antecedentesMedicos: antecedentes,
  };
};

const nuevoClienteSchema = Yup.object().shape({
  nombres: Yup.string(),
  apellidoPaterno: Yup.string(),
  apellidoMaterno: Yup.string(),
  numeroDocumento: Yup.string(),
  motivo: textoObligatorio(VALIDATION_MESSAGES.REQUIRED.MOTIVO_CONSULTA, LARGO.TEXTO_CONSULTA),
  diagnostico: textoObligatorio(VALIDATION_MESSAGES.REQUIRED.DIAGNOSTICO, LARGO.TEXTO_CONSULTA),
});

const AgregarConsulta = () => {
  const { idCita, numeroDocumento: numeroDocumentoParam } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const docNum = useMemo(() => {
    if (!numeroDocumentoParam) return "";
    try {
      return decodeURIComponent(numeroDocumentoParam);
    } catch {
      return numeroDocumentoParam;
    }
  }, [numeroDocumentoParam]);

  const { cita, historiales, prev, next, total } = useSelector((state) => state.cita);

  const [listaHistorial, setListaHistorial] = useState([]);

  const [currentPage, setCurrentPage] = useState(0);
  const [itemsPerPage, setItemsPerPage] = useState(3);

  const [disabledPrev, setDisabledPrev] = useState(false);
  const [disabledNext, setDisabledNext] = useState(false);
  const [historialDetalle, setHistorialDetalle] = useState(null);
  const [informeText, setInformeText] = useState("");
  const [motivoDraft, setMotivoDraft] = useState("");
  const [diagnosticoDraft, setDiagnosticoDraft] = useState("");
  const [syncHistoriaClinica, setSyncHistoriaClinica] = useState(true);
  const [downloadingWord, setDownloadingWord] = useState(false);
  const isEditing = Boolean(cita?.atendido);

  const [modal, setModal] = useState(false);

  const [openSections, setOpenSections] = useState({
    consulta: true,
    odontograma: false,
    informe: false,
    historial: false,
  });

  const toggleSection = (section) => {
    setOpenSections((prev) => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  useEffect(() => {
    if (!idCita) return;
    const id = Number(idCita);
    if (Number.isNaN(id)) return;
    dispatch(getCita(id));
  }, [dispatch, idCita]);

  useEffect(() => {
    if (cita?.idCita) {
      setInformeText(cita.informe || "");
      setMotivoDraft(cita.motivo || "");
      setDiagnosticoDraft(cita.diagnostico || "");
    }
  }, [cita?.idCita, cita?.informe, cita?.motivo, cita?.diagnostico]);

  useEffect(() => {
    if (!docNum) return;
    dispatch(
      getHistorialCitas({
        numeroDocumento: docNum,
        page: currentPage,
        size: itemsPerPage,
      }),
    );
  }, [dispatch, docNum, currentPage, itemsPerPage]);

  useEffect(() => {
    if (historiales) {
      setListaHistorial(historiales);
      setDisabledPrev(prev);
      setDisabledNext(next);
    }
  }, [historiales, prev, next, currentPage]);

  const handleDownloadWord = async () => {
    if (!informeText?.trim()) {
      toast.warn("No hay informe para descargar. Escriba o dicte el texto primero.");
      return;
    }
    setDownloadingWord(true);
    try {
      const hc = cita?.historiaClinica;
      const paciente = [hc?.nombres, hc?.apellidoPaterno, hc?.apellidoMaterno]
        .filter(Boolean)
        .join(" ")
        .trim();
      await downloadConsultaInformeDocx({
        paciente: paciente || "Paciente",
        documento: hc?.numeroDocumento || docNum || "",
        fecha:
          cita?.fechaAtencion || cita?.programacionDetalle?.fecha || dayjs().format("YYYY-MM-DD"),
        medico: nombreMedicoDeCita(cita),
        motivo: motivoDraft || cita?.motivo || "",
        diagnostico: diagnosticoDraft || cita?.diagnostico || "",
        informe: informeText,
      });
      toast.success("Informe Word descargado");
    } catch (error) {
      console.error(error);
      toast.error(error?.message || "No se pudo generar el Word");
    } finally {
      setDownloadingWord(false);
    }
  };

  const handleSubmit = (values) => {
    const c = values.cita;
    if (
      !c?.idCita ||
      !c?.historiaClinica?.idHistoriaClinica ||
      !c?.horario?.idHorario ||
      !c?.programacionDetalle?.idProgramacionDetalle
    ) {
      toast.error(VALIDATION_MESSAGES.ERROR.CONSULTA_DATOS_FALTANTES);
      return;
    }

    const informeFinal = (informeText || "").trim() || null;

    dispatch(
      editarCita({
        idCita: c.idCita,
        idHistoriaClinica: c.historiaClinica.idHistoriaClinica,
        idHorario: c.horario.idHorario,
        idProgramacionDetalle: c.programacionDetalle.idProgramacionDetalle,
        informe: informeFinal,
        motivo: values.motivo?.trim() || null,
        diagnostico: values.diagnostico?.trim() || null,
        atendido: true,
      }),
    )
      .unwrap()
      .then(async (resultado) => {
        if (syncHistoriaClinica) {
          const payload = buildHistoriaClinicaPayload(c.historiaClinica, {
            motivo: values.motivo,
            diagnostico: values.diagnostico,
            informe: informeFinal,
          });
          if (payload) {
            try {
              await dispatch(modificarHistoriaClinica(payload)).unwrap();
            } catch (error) {
              toast.warn(error?.message || VALIDATION_MESSAGES.ERROR.CONSULTA_HC_PARCIAL);
              navigate("/dashboard/listar-consulta");
              return;
            }
          }
        }
        toast.success(
          resultado.message ||
            (isEditing
              ? VALIDATION_MESSAGES.SUCCESS.CONSULTA_ACTUALIZADA
              : VALIDATION_MESSAGES.SUCCESS.CONSULTA_REGISTRADA),
        );
        navigate("/dashboard/listar-consulta");
      })
      .catch((errores) => {
        toast.error(errores.message);
      });
  };

  const handlePrev = () => {
    if (!disabledPrev) {
      const pagina = currentPage - 1;
      setCurrentPage(currentPage - 1);
      pagination(pagina);
    }
  };
  const handleNext = () => {
    if (!disabledNext) {
      const pagina = currentPage + 1;
      setCurrentPage(pagina);
      pagination(pagina);
    }
  };

  const pagination = (pagina) => {
    if (!docNum) return;
    dispatch(
      getHistorialCitas({
        numeroDocumento: docNum,
        page: pagina,
        size: itemsPerPage,
      }),
    );
  };

  const handleChangeModal = (citaHistorial) => {
    setHistorialDetalle(citaHistorial || null);
    setModal(true);
  };
  function closeModal() {
    setModal(false);
    setHistorialDetalle(null);
  }
  if (!idCita || !docNum) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-6 text-amber-900">
          <h2 className="text-lg font-semibold mb-2">Faltan datos en la URL</h2>
          <p className="mb-4">
            Para registrar una consulta debe abrir esta pantalla desde la lista de consultas del día
            o el dashboard, con la ruta{" "}
            <code className="text-sm bg-white px-1 rounded">
              /dashboard/agregar-consulta/&lt;idCita&gt;/&lt;numeroDocumento&gt;
            </code>
            .
          </p>
          <Link
            to="/dashboard/listar-consulta"
            className="inline-flex text-sky-700 font-medium underline"
          >
            Ir a lista de consultas
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        {/* Acordeón de Registrar Consulta */}
        <div className="mb-4">
          <button
            type="button"
            onClick={() => toggleSection("consulta")}
            className="w-full bg-white p-4 flex justify-between items-center rounded-lg shadow-md hover:bg-gray-50 transition-colors"
          >
            <span className="text-lg font-semibold text-gray-800">
              {isEditing ? "Editar consulta" : "Datos de la consulta"}
            </span>
            <svg
              className={`w-6 h-6 transform transition-transform ${openSections.consulta ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>

          <div
            className={`mt-2 transition-all duration-200 ease-in-out ${openSections.consulta ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0 overflow-hidden"}`}
          >
            <div className="bg-white shadow-lg rounded-lg p-6">
              <Formik
                initialValues={{
                  nombres: cita?.historiaClinica?.nombres ?? "",
                  apellidoPaterno: cita?.historiaClinica?.apellidoPaterno ?? "",
                  apellidoMaterno: cita?.historiaClinica?.apellidoMaterno ?? "",
                  numeroDocumento: cita?.historiaClinica?.numeroDocumento ?? docNum ?? "",
                  motivo: cita?.motivo ?? "",
                  diagnostico: cita?.diagnostico ?? "",
                  cita: cita && Object.keys(cita).length ? cita : {},
                }}
                enableReinitialize={true}
                onSubmit={(values, { resetForm }) => {
                  handleSubmit(values, resetForm);
                }}
                validationSchema={nuevoClienteSchema}
              >
                {({ errors, touched, values, setFieldValue }) => (
                  <Form className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div>
                        <label
                          htmlFor="numeroDocumento"
                          className="block text-sm font-medium text-gray-700 mb-1"
                        >
                          Número de Documento
                        </label>
                        <Field
                          id="numeroDocumento"
                          type="text"
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-sky-500 focus:border-transparent bg-gray-50"
                          name="numeroDocumento"
                          disabled={true}
                        />
                        {errors.numeroDocumento && touched.numeroDocumento && (
                          <div className="text-red-500 text-sm mt-1">{errors.numeroDocumento}</div>
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="nombres"
                          className="block text-sm font-medium text-gray-700 mb-1"
                        >
                          Nombre Completo
                        </label>
                        <input
                          id="nombres"
                          type="text"
                          className="w-full p-2 border border-gray-300 rounded-md focus:ring-2 focus:ring-sky-500 focus:border-transparent bg-gray-50"
                          value={[values.nombres, values.apellidoPaterno, values.apellidoMaterno]
                            .filter(Boolean)
                            .join(" ")}
                          disabled={true}
                          readOnly
                        />
                        {errors.nombres && touched.nombres && (
                          <div className="text-red-500 text-sm mt-1">{errors.nombres}</div>
                        )}
                      </div>
                    </div>

                    <VoiceDictationField
                      id="motivo-consulta"
                      idCita={cita?.idCita ?? null}
                      label="Motivo de la Consulta"
                      rows={4}
                      value={values.motivo || ""}
                      onChange={(text) => {
                        setFieldValue("motivo", text);
                        setMotivoDraft(text);
                      }}
                      placeholder="Dicte o escriba el motivo de la consulta"
                    />
                    {errors.motivo && touched.motivo && (
                      <div className="text-red-500 text-sm mt-1">{errors.motivo}</div>
                    )}

                    <VoiceDictationField
                      id="diagnostico-consulta"
                      idCita={cita?.idCita ?? null}
                      label="Diagnóstico"
                      rows={4}
                      value={values.diagnostico || ""}
                      onChange={(text) => {
                        setFieldValue("diagnostico", text);
                        setDiagnosticoDraft(text);
                      }}
                      placeholder="Dicte o escriba el diagnóstico"
                    />
                    {errors.diagnostico && touched.diagnostico && (
                      <div className="text-red-500 text-sm mt-1">{errors.diagnostico}</div>
                    )}

                    <label className="flex items-start gap-2 text-sm text-gray-700">
                      <input
                        type="checkbox"
                        className="mt-1"
                        checked={syncHistoriaClinica}
                        onChange={(e) => setSyncHistoriaClinica(e.target.checked)}
                      />
                      <span>
                        Al guardar, actualizar también la <strong>historia clínica</strong> con
                        motivo, diagnóstico e informe dictado.
                      </span>
                    </label>

                    <div>
                      <input
                        type="submit"
                        value={isEditing ? "Guardar cambios" : "Registrar Consulta"}
                        className="w-full bg-sky-600 text-white py-3 px-4 rounded-md font-semibold hover:bg-sky-700 transition-colors cursor-pointer"
                      />
                    </div>
                  </Form>
                )}
              </Formik>
            </div>
          </div>
        </div>

        {/* Acordeón de Odontograma */}
        <div className="mb-4">
          <button
            onClick={() => toggleSection("odontograma")}
            className="w-full bg-white p-4 flex justify-between items-center rounded-lg shadow-md hover:bg-gray-50 transition-colors"
          >
            <h2 className="text-xl font-semibold text-gray-800">Odontograma</h2>
            <svg
              className={`w-6 h-6 transform transition-transform ${openSections.odontograma ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>

          <div
            className={`mt-2 transition-all duration-200 ease-in-out ${openSections.odontograma ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0 overflow-hidden"}`}
          >
            <div className="bg-white shadow-lg rounded-lg p-3">
              <Odontograma
                idHistoriaClinica={cita?.historiaClinica?.idHistoriaClinica ?? null}
                idCita={cita?.idCita ?? null}
              />
            </div>
          </div>
        </div>

        {/* Acordeón de Informe */}
        <div className="mb-4">
          <button
            onClick={() => toggleSection("informe")}
            className="w-full bg-white p-4 flex justify-between items-center rounded-lg shadow-md hover:bg-gray-50 transition-colors"
          >
            <h2 className="text-xl font-semibold text-gray-800">Informe</h2>
            <svg
              className={`w-6 h-6 transform transition-transform ${openSections.informe ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>

          <div
            className={`mt-2 transition-all duration-200 ease-in-out ${openSections.informe ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0 overflow-hidden"}`}
          >
            <div className="bg-white shadow-lg rounded-lg p-6 space-y-4">
              <VoiceDictationField
                id="informe-consulta"
                idCita={cita?.idCita ?? null}
                label="Informe / Evolución"
                rows={10}
                value={informeText}
                onChange={setInformeText}
                placeholder="Escriba o dicte el informe aquí..."
              />
              <button
                type="button"
                onClick={handleDownloadWord}
                disabled={downloadingWord || !informeText?.trim()}
                className="w-full px-4 py-2 rounded-md font-medium bg-emerald-600 text-white hover:bg-emerald-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {downloadingWord ? "Generando Word..." : "Descargar Word"}
              </button>
            </div>
          </div>
        </div>

        {/* Acordeón de Historial */}
        <div className="mb-4">
          <button
            onClick={() => toggleSection("historial")}
            className="w-full bg-white p-4 flex justify-between items-center rounded-lg shadow-md hover:bg-gray-50 transition-colors"
          >
            <h2 className="text-xl font-semibold text-gray-800">Historial de Consultas</h2>
            <svg
              className={`w-6 h-6 transform transition-transform ${openSections.historial ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>

          <div
            className={`mt-2 transition-all duration-200 ease-in-out ${openSections.historial ? "max-h-[2000px] opacity-100" : "max-h-0 opacity-0 overflow-hidden"}`}
          >
            <div className="bg-white shadow-lg rounded-lg p-6">
              <div className="overflow-x-auto rounded-lg border border-gray-200">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th
                        scope="col"
                        className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider"
                      >
                        Fecha
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider"
                      >
                        Motivo
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider"
                      >
                        Informe
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider"
                      >
                        Ver
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {listaHistorial.length ? (
                      listaHistorial.map((item) => {
                        const fecha = item?.programacionDetalle?.fecha;
                        const motivoPreview = (item?.motivo || "").trim();
                        const informePreview = (item?.informe || "").trim();
                        return (
                          <tr key={item.idCita} className="hover:bg-sky-50/40">
                            <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-800">
                              {fecha ? dayjs(fecha).format("DD/MM/YYYY") : "—"}
                            </td>
                            <td
                              className="px-4 py-3 text-sm text-gray-600 max-w-[180px] truncate"
                              title={motivoPreview}
                            >
                              {motivoPreview || "—"}
                            </td>
                            <td
                              className="px-4 py-3 text-sm text-gray-600 max-w-[180px] truncate"
                              title={informePreview}
                            >
                              {informePreview || "—"}
                            </td>
                            <td className="px-4 py-3 whitespace-nowrap text-right">
                              <button
                                type="button"
                                className="px-3 py-1.5 text-sm text-sky-700 font-medium hover:bg-sky-100 rounded transition-colors"
                                onClick={() => handleChangeModal(item)}
                              >
                                Ver detalle
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    ) : (
                      <tr>
                        <td
                          colSpan={4}
                          className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-center"
                        >
                          No hay consultas registradas
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {total && total > ITEMS_POR_PAGINA && (
                <div className="mt-4">
                  <Pagination
                    totalPosts={listaHistorial.length}
                    itemsPerPage={itemsPerPage}
                    setCurrentPage={setCurrentPage}
                    currentPage={currentPage}
                    handlePrev={handlePrev}
                    handleNext={handleNext}
                    disabledPrev={disabledPrev}
                    setDisabledPrev={setDisabledPrev}
                    disabledNext={disabledNext}
                    setDisabledNext={setDisabledNext}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        <Dialog
          header="Detalle de Consulta"
          visible={modal}
          onHide={closeModal}
          style={{ width: "min(640px, 95vw)" }}
          dismissableMask
          draggable={false}
        >
          <AtencionDetalleModal
            motivo={historialDetalle?.motivo}
            diagnostico={historialDetalle?.diagnostico}
            informe={historialDetalle?.informe}
            fecha={historialDetalle?.programacionDetalle?.fecha}
            paciente={[
              historialDetalle?.historiaClinica?.nombres,
              historialDetalle?.historiaClinica?.apellidoPaterno,
              historialDetalle?.historiaClinica?.apellidoMaterno,
            ]
              .filter(Boolean)
              .join(" ")}
            documento={historialDetalle?.historiaClinica?.numeroDocumento || docNum || ""}
            medico={nombreMedicoDeCita(historialDetalle)}
            onClose={closeModal}
          />
        </Dialog>
      </div>
    </>
  );
};

export default AgregarConsulta;
