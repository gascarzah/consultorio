import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import dayjs from "dayjs";
import { toast } from "react-toastify";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import timeGridPlugin from "@fullcalendar/timegrid";
import interactionPlugin from "@fullcalendar/interaction";
import esLocale from "@fullcalendar/core/locales/es";

import { getCitasRango } from "../../slices/citaSlice";
import { getOdontologosPorEmpresa } from "../../slices/empleadoSlice";
import { getUsuario } from "../../slices/usuarioSlice";

// Horario de atención: 08:00-13:00 y 14:00-19:00, de lunes a sábado.
const BUSINESS_HOURS = [
  { daysOfWeek: [0, 1, 2, 3, 4, 5, 6], startTime: "08:00", endTime: "13:00" },
  { daysOfWeek: [0, 1, 2, 3, 4, 5, 6], startTime: "14:00", endTime: "19:00" },
];

const HORA_24 = { hour: "2-digit", minute: "2-digit", hour12: false };

const nombreCompleto = (p) =>
  [p?.apellidoPaterno, p?.apellidoMaterno, p?.nombres].filter(Boolean).join(" ").trim();

/** Primer apellido y primer nombre ("sanchez yelyna"), para columnas angostas. */
const nombreCorto = (p) =>
  [
    p?.apellidoPaterno,
    String(p?.nombres ?? "")
      .trim()
      .split(/\s+/)[0],
  ]
    .filter(Boolean)
    .join(" ")
    .trim();

/** "08:30 - 09:00" -> { inicio: "08:30", fin: "09:00" } */
const parseBloque = (descripcion) => {
  const m = /(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})/.exec(descripcion || "");
  if (!m) return null;
  const pad = (n) => String(n).padStart(2, "0");
  return { inicio: `${pad(m[1])}:${m[2]}`, fin: `${pad(m[3])}:${m[4]}` };
};

const citaAEvento = (cita) => {
  const fecha = cita?.programacionDetalle?.fecha;
  const bloque = parseBloque(cita?.horario?.descripcion);
  if (!fecha || !bloque) return null;

  const paciente = nombreCompleto(cita.historiaClinica);
  const empleado = cita.programacionDetalle.empleado;
  const atendido = Boolean(cita.atendido);
  const color = !paciente ? "#9ca3af" : atendido ? "#16a34a" : "#0284c7";

  return {
    id: String(cita.idCita),
    start: `${fecha}T${bloque.inicio}:00`,
    end: `${fecha}T${bloque.fin}:00`,
    title: paciente || "Sin paciente",
    backgroundColor: color,
    borderColor: color,
    extendedProps: {
      idCita: cita.idCita,
      numeroDocumento: cita.historiaClinica?.numeroDocumento ?? null,
      pacienteCorto: nombreCorto(cita.historiaClinica) || paciente || "Sin paciente",
      medico: nombreCompleto(empleado),
      numeroDocumentoMedico: empleado?.numeroDocumento ?? null,
      atendido,
    },
  };
};

// Bajo 640px siete columnas no caben: se abre en vista Día y la semana usa "L 21".
const esPantallaAngosta = () =>
  typeof window !== "undefined" && window.matchMedia?.("(max-width: 639px)").matches;

const FECHA_NUMERICA = { day: "2-digit", month: "2-digit", year: "numeric" };

const VISTAS = {
  timeGridDay: { titleFormat: FECHA_NUMERICA },
  timeGridWeek: {
    titleFormat: FECHA_NUMERICA,
    dayHeaderFormat: { weekday: "short", day: "2-digit", month: "2-digit", omitCommas: true },
  },
};

const VISTAS_ANGOSTAS = {
  ...VISTAS,
  timeGridWeek: { ...VISTAS.timeGridWeek, dayHeaderFormat: { weekday: "narrow", day: "numeric" } },
};

const Agenda = () => {
  const [angosta] = useState(esPantallaAngosta);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const calendarRef = useRef(null);
  const peticion = useRef(0);

  const { email } = useSelector((state) => state.auth);
  const { user } = useSelector((state) => state.usuario);

  const [eventos, setEventos] = useState([]);
  const [medicos, setMedicos] = useState([]);
  // Médicos vistos en las citas cargadas. Solo crece: así el filtro no pierde la opción elegida
  // al cambiar de semana, y funciona aunque la lista por empresa venga vacía (p. ej. SUPER).
  const [medicosDeCitas, setMedicosDeCitas] = useState({});
  const [filtroElegido, setMedicoFiltro] = useState("");
  const [cargando, setCargando] = useState(false);

  // Un médico solo ve sus citas (el backend ya filtra): su filtro queda fijo y no se puede cambiar.
  const esMedico = Boolean(user?.esMedico && user?.numeroDocumento);
  const medicoFiltro = esMedico ? user.numeroDocumento : filtroElegido;

  useEffect(() => {
    if (email) dispatch(getUsuario(email));
  }, [email, dispatch]);

  useEffect(() => {
    // El médico tiene el filtro fijo y el backend le niega esta lista (403): no la pidas.
    if (!user?.idEmpresa || esMedico) return;
    dispatch(getOdontologosPorEmpresa(user.idEmpresa))
      .unwrap()
      .then((lista) => setMedicos(Array.isArray(lista) ? lista : []))
      .catch(() => setMedicos([]));
  }, [user?.idEmpresa, esMedico, dispatch]);

  // FullCalendar avisa cada vez que cambia el rango visible (vista, mes, semana, día).
  const cargarRango = useCallback(
    ({ start, end }) => {
      const desde = dayjs(start).format("YYYY-MM-DD");
      const hasta = dayjs(end).subtract(1, "day").format("YYYY-MM-DD");
      const numero = ++peticion.current;
      setCargando(true);
      dispatch(getCitasRango({ desde, hasta }))
        .unwrap()
        .then((citas) => {
          if (numero !== peticion.current) return;
          const nuevos = citas.map(citaAEvento).filter(Boolean);
          setEventos(nuevos);
          setMedicosDeCitas((previos) => {
            const siguientes = { ...previos };
            nuevos.forEach(({ extendedProps: { numeroDocumentoMedico, medico } }) => {
              if (numeroDocumentoMedico && !siguientes[numeroDocumentoMedico]) {
                siguientes[numeroDocumentoMedico] = medico;
              }
            });
            return siguientes;
          });
        })
        .catch((error) => {
          if (numero !== peticion.current) return;
          setEventos([]);
          toast.error(error?.message || "No se pudo cargar la agenda");
        })
        .finally(() => {
          if (numero === peticion.current) setCargando(false);
        });
    },
    [dispatch],
  );

  const eventosFiltrados = useMemo(
    () =>
      medicoFiltro
        ? eventos.filter((e) => e.extendedProps.numeroDocumentoMedico === medicoFiltro)
        : eventos,
    [eventos, medicoFiltro],
  );

  // Opciones del filtro: médicos de la empresa + los que aparecen en las citas.
  const opcionesMedico = useMemo(() => {
    const mapa = new Map();
    if (esMedico) mapa.set(user.numeroDocumento, user.nombreCompleto);
    Object.entries(medicosDeCitas).forEach(([documento, etiqueta]) =>
      mapa.set(documento, etiqueta),
    );
    medicos.forEach((m) => {
      const etiqueta = `${[m.apellidoPaterno, m.apellidoMaterno].filter(Boolean).join(" ")}, ${m.nombres}`;
      mapa.set(m.numeroDocumento, etiqueta);
    });
    return [...mapa.entries()]
      .map(([numeroDocumento, etiqueta]) => ({ numeroDocumento, etiqueta }))
      .sort((a, b) => a.etiqueta.localeCompare(b.etiqueta, "es", { sensitivity: "base" }));
  }, [medicos, medicosDeCitas, esMedico, user?.numeroDocumento, user?.nombreCompleto]);

  // Médico para agendar en un hueco: el del filtro o, si hay uno solo, ese.
  const medicoParaAgendar =
    medicoFiltro || (opcionesMedico.length === 1 ? opcionesMedico[0].numeroDocumento : "");

  const handleDateClick = (info) => {
    // En la vista de mes, un clic en un día abre ese día.
    if (info.view.type === "dayGridMonth") {
      calendarRef.current?.getApi().changeView("timeGridDay", info.date);
      return;
    }
    if (!medicoParaAgendar) {
      toast.info("Elige un médico en el filtro para agendar en un hueco.");
      return;
    }
    const fecha = dayjs(info.date).format("YYYY-MM-DD");
    const hora = dayjs(info.date).format("HH:mm");
    if (hora >= "13:00" && hora < "14:00") {
      toast.info("De 13:00 a 14:00 no hay atención.");
      return;
    }
    navigate(
      `/dashboard/listar-cita/agregar-cita?fecha=${fecha}&hora=${hora}&medico=${encodeURIComponent(medicoParaAgendar)}`,
    );
  };

  const handleEventClick = ({ event }) => {
    const { idCita, numeroDocumento } = event.extendedProps;
    if (numeroDocumento) {
      navigate(`/dashboard/agregar-consulta/${idCita}/${encodeURIComponent(numeroDocumento)}`);
    } else {
      navigate(`/dashboard/listar-cita/editar-cita/${idCita}`);
    }
  };

  const renderEvento = (arg) => {
    const { medico, atendido, pacienteCorto } = arg.event.extendedProps;
    const compacta = arg.view.type !== "timeGridDay";
    const mostrarMedico = medico && !medicoFiltro && !compacta;
    return (
      <div
        className="h-full flex items-center gap-1 px-1.5 overflow-hidden text-xs leading-none"
        title={`${arg.timeText} ${arg.event.title}${medico ? ` · ${medico}` : ""}${atendido ? " (Atendido)" : ""}`}
      >
        <span className="font-semibold shrink-0">{arg.timeText}</span>
        <span className="truncate font-medium">{compacta ? pacienteCorto : arg.event.title}</span>
        {mostrarMedico && <span className="truncate opacity-85 text-[11px]">· {medico}</span>}
      </div>
    );
  };

  return (
    <div className="card">
      <div className="card-header flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-lg font-medium text-sky-900">Agenda de citas</h3>
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3 text-xs text-gray-600">
            <span className="flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#0284c7" }} />{" "}
              Programada
            </span>
            <span className="flex items-center gap-1">
              <span className="inline-block h-3 w-3 rounded-sm" style={{ background: "#16a34a" }} />{" "}
              Atendida
            </span>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            Médico
            <select
              value={medicoFiltro}
              onChange={(e) => setMedicoFiltro(e.target.value)}
              disabled={esMedico}
              className="p-2 border rounded-lg bg-gray-50 text-sm disabled:opacity-70"
            >
              {!esMedico && <option value="">Todos</option>}
              {opcionesMedico.map((m) => (
                <option key={m.numeroDocumento} value={m.numeroDocumento}>
                  {m.etiqueta}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
      <div className={`card-body agenda-calendar ${cargando ? "opacity-70" : ""}`}>
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, timeGridPlugin, interactionPlugin]}
          locale={esLocale}
          initialView={angosta ? "timeGridDay" : "timeGridWeek"}
          views={angosta ? VISTAS_ANGOSTAS : VISTAS}
          headerToolbar={{
            left: "prev,next today",
            center: "title",
            right: "dayGridMonth,timeGridWeek,timeGridDay",
          }}
          firstDay={1}
          allDaySlot={false}
          slotMinTime="08:00:00"
          slotMaxTime="19:00:00"
          slotDuration="00:30:00"
          slotLabelInterval="01:00:00"
          slotLabelFormat={HORA_24}
          eventTimeFormat={HORA_24}
          displayEventEnd={false}
          businessHours={BUSINESS_HOURS}
          nowIndicator
          height="auto"
          events={eventosFiltrados}
          eventContent={renderEvento}
          datesSet={cargarRango}
          dateClick={handleDateClick}
          eventClick={handleEventClick}
        />
      </div>
    </div>
  );
};

export default Agenda;
