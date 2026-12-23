import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { toast } from "react-toastify";
import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import {
  getOdontogramaActual,
  getOdontogramaHistorial,
  getOdontogramaPorId,
  getOdontogramaVersiones,
  guardarOdontograma,
} from "../../slices/odontogramaSlice";
import {
  ESTADO_COLOR,
  LOWER_PERM,
  LOWER_TEMP,
  PROCEDURES,
  PROC_BY_ID,
  SURFACES,
  UPPER_PERM,
  UPPER_TEMP,
  estadoInicial,
  odontogramaReducer,
  surfaceMap,
  surfaceName,
  toothName,
} from "./odontogramaModel";
import { OdontogramaVoz } from "./OdontogramaVoz";
import "./Odontograma.css";

// --- Geometría (coordenadas del viewBox) -----------------------------------
const S = 44; // lado del cuadrado de cada pieza
const INSET = 14; // lado = S - 2*INSET → cuadrado central (oclusal)
const PITCH = 48;
const MID_GAP = 28;
const MARGIN_X = 36;
const ROW_H = 86;
const slotX = (i) => MARGIN_X + i * PITCH + (i >= 8 ? MID_GAP : 0);
const MID_X = (slotX(7) + S + slotX(8)) / 2;
const CHART_W = slotX(15) + S + MARGIN_X;

function buildRows(showTemp) {
  const rows = [];
  let y = 6;
  rows.push({ id: "ps", arch: "upper", teeth: UPPER_PERM, slot0: 0, y });
  y += ROW_H;
  if (showTemp) {
    rows.push({ id: "ts", arch: "upper", teeth: UPPER_TEMP, slot0: 3, y });
    y += ROW_H + 10;
    rows.push({ id: "ti", arch: "lower", teeth: LOWER_TEMP, slot0: 3, y });
    y += ROW_H;
  } else {
    y += 10;
  }
  rows.push({ id: "pi", arch: "lower", teeth: LOWER_PERM, slot0: 0, y });
  y += ROW_H;
  return { rows, height: y + 22 };
}

const pts = (arr) => arr.map((p) => p.join(",")).join(" ");

function polygons(x, y) {
  const A = [x, y];
  const B = [x + S, y];
  const C = [x + S, y + S];
  const D = [x, y + S];
  const a = [x + INSET, y + INSET];
  const b = [x + S - INSET, y + INSET];
  const c = [x + S - INSET, y + S - INSET];
  const d = [x + INSET, y + S - INSET];
  return {
    top: [A, B, b, a],
    right: [B, C, c, b],
    bottom: [C, D, d, c],
    left: [D, A, a, d],
    center: [a, b, c, d],
  };
}

const fmtFecha = (iso) => {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("es-PE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const textoEvento = (e) => {
  const proc = PROC_BY_ID[e.procedimiento]?.name || e.procedimiento;
  const cara = e.superficie ? ` · ${surfaceName(e.superficie).toLowerCase()}` : "";
  return `${e.accion === "APLICAR" ? "Aplicó" : "Quitó"} ${proc.toLowerCase()}${cara}`;
};

// --- Pieza dental ------------------------------------------------------------
function Tooth({
  tooth,
  x,
  y,
  arch,
  celdas,
  selected,
  selectedSurface,
  resaltada = false,
  onSurfaceDown,
  onSurfaceEnter,
  onSurfaceContext,
  onLabelClick,
  onLeave,
}) {
  const polys = polygons(x, y);
  const map = surfaceMap(tooth, arch);
  const pieza = celdas?.pieza;
  const upper = arch === "upper";
  const numY = upper ? y - 6 : y + S + 14;
  const codeY = upper ? y + S + 13 : y - 6;
  const cx = x + S / 2;
  const cy = y + S / 2;

  const codes = [];
  Object.values(celdas || {}).forEach((cell) => {
    const code = PROC_BY_ID[cell.id]?.code;
    if (code && !codes.some((c) => c.code === code && c.estado === cell.estado)) {
      codes.push({ code, estado: cell.estado });
    }
  });

  const colorPieza = pieza ? ESTADO_COLOR[pieza.estado] : null;

  return (
    <g className="odo-tooth" data-tooth={tooth}>
      <g opacity={pieza?.id === "missing" ? 0.4 : 1}>
        {Object.entries(polys).map(([lado, puntos]) => {
          const surface = map[lado];
          const cell = celdas?.[surface];
          const sel = selected && selectedSurface === surface;
          return (
            <polygon
              key={lado}
              className={`odo-surf${sel ? " is-sel" : ""}`}
              data-tooth={tooth}
              data-surface={surface}
              points={pts(puntos)}
              fill={cell ? ESTADO_COLOR[cell.estado] : "#ffffff"}
              stroke="#334155"
              strokeWidth="1"
              onPointerDown={(e) => onSurfaceDown(e, tooth, surface)}
              onPointerEnter={(e) => onSurfaceEnter(e, tooth, surface)}
              onPointerLeave={onLeave}
              onContextMenu={(e) => onSurfaceContext(e, tooth, surface)}
            >
              <title>
                {`Pieza ${tooth} · ${surfaceName(surface)}${
                  cell ? ` — ${PROC_BY_ID[cell.id]?.name} (${cell.estado})` : ""
                }`}
              </title>
            </polygon>
          );
        })}
      </g>

      {/* Símbolos de pieza completa (no interceptan el puntero) */}
      <g
        pointerEvents="none"
        fill="none"
        stroke={colorPieza || "none"}
        strokeWidth="2.6"
        strokeLinecap="round"
      >
        {pieza?.id === "crown" && <circle cx={cx} cy={cy} r={S / 2 + 3} />}
        {pieza?.id === "root_canal" && <line x1={cx} y1={y - 2} x2={cx} y2={y + S + 2} />}
        {pieza?.id === "missing" && <line x1={x - 2} y1={cy} x2={x + S + 2} y2={cy} />}
        {pieza?.id === "extraction" && (
          <>
            <line x1={x} y1={y} x2={x + S} y2={y + S} />
            <line x1={x + S} y1={y} x2={x} y2={y + S} />
          </>
        )}
        {pieza?.id === "implant" && (
          <rect x={x + 3} y={y + 3} width={S - 6} height={S - 6} rx="4" strokeDasharray="4 3" />
        )}
      </g>

      {resaltada && (
        <rect
          className="odo-voz-flash"
          pointerEvents="none"
          x={x - 5}
          y={y - 5}
          width={S + 10}
          height={S + 10}
          rx="5"
        />
      )}

      {selected && (
        <g pointerEvents="none">
          <rect
            x={x - 3}
            y={y - 3}
            width={S + 6}
            height={S + 6}
            rx="4"
            fill="none"
            stroke="#16a34a"
            strokeWidth="2"
          />
        </g>
      )}

      <text
        x={cx}
        y={numY}
        textAnchor="middle"
        className={`odo-num${selected ? " is-selected" : ""}`}
        onPointerDown={(e) => {
          if (e.button === 0) onLabelClick(tooth);
        }}
      >
        {tooth}
      </text>

      {codes.length > 0 && (
        <text x={cx} y={codeY} textAnchor="middle" className="odo-code" pointerEvents="none">
          {codes.map((c, i) => (
            <tspan key={`${c.code}-${c.estado}`} fill={ESTADO_COLOR[c.estado]}>
              {i > 0 ? " " : ""}
              {c.code}
            </tspan>
          ))}
        </text>
      )}
    </g>
  );
}

// --- Componente principal ----------------------------------------------------
export const Odontograma = ({ idHistoriaClinica = null, idCita = null, readOnly = false }) => {
  const dispatch = useDispatch();
  const [state, dispatchOdo] = useReducer(odontogramaReducer, estadoInicial);
  const [tool, setTool] = useState(null); // id de procedimiento | "borrar" | null
  const [estado, setEstado] = useState("azul");
  const [sel, setSel] = useState(null); // { tooth, surface|null }
  const [hover, setHover] = useState(null);
  const [showTemp, setShowTemp] = useState(false);
  const [observaciones, setObservaciones] = useState("");
  const [actual, setActual] = useState(null);
  const [versiones, setVersiones] = useState([]);
  const [historial, setHistorial] = useState([]);
  const [viewing, setViewing] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const painting = useRef(false);
  const [resaltadas, setResaltadas] = useState([]); // piezas tocadas por el último dictado
  const resaltadoTimer = useRef(null);

  useEffect(() => () => clearTimeout(resaltadoTimer.current), []);

  const persistente = Boolean(idHistoriaClinica);
  const soloLectura = readOnly || viewing !== null;
  const datos = viewing ? viewing.datos || {} : state.datos;
  const sinGuardar = state.eventos.length > 0;

  const { rows, height } = useMemo(() => buildRows(showTemp), [showTemp]);

  // Posición de cada pieza visible (para navegar con el teclado).
  const posiciones = useMemo(() => {
    const out = {};
    rows.forEach((row, r) => {
      row.teeth.forEach((tooth, i) => {
        out[tooth] = { row: r, slot: row.slot0 + i, idx: i };
      });
    });
    return out;
  }, [rows]);

  // ---- Carga desde el backend ----
  const cargar = useCallback(async () => {
    if (!idHistoriaClinica) return;
    setCargando(true);
    try {
      const [ult, vers, hist] = await Promise.all([
        dispatch(getOdontogramaActual(idHistoriaClinica)).unwrap(),
        dispatch(getOdontogramaVersiones(idHistoriaClinica)).unwrap(),
        dispatch(getOdontogramaHistorial(idHistoriaClinica)).unwrap(),
      ]);
      setActual(ult);
      setVersiones(vers);
      setHistorial(hist);
      setViewing(null);
      dispatchOdo({ type: "load", datos: ult?.datos || {} });
    } catch (error) {
      toast.error(error?.message || "No se pudo cargar el odontograma");
    } finally {
      setCargando(false);
    }
  }, [dispatch, idHistoriaClinica]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // Soltar el botón fuera del gráfico también termina el "pincel".
  useEffect(() => {
    const fin = () => {
      painting.current = false;
    };
    window.addEventListener("pointerup", fin);
    return () => window.removeEventListener("pointerup", fin);
  }, []);

  // Aviso del navegador si hay cambios sin guardar.
  useEffect(() => {
    if (!sinGuardar || !persistente) return undefined;
    const aviso = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", aviso);
    return () => window.removeEventListener("beforeunload", aviso);
  }, [sinGuardar, persistente]);

  // ---- Acciones sobre el gráfico ----
  const aplicar = useCallback(
    (tooth, surface, { silencioso = false } = {}) => {
      if (soloLectura || !tool) return;
      if (tool === "borrar") {
        dispatchOdo({ type: "erase", tooth, surface });
        return;
      }
      const proc = PROC_BY_ID[tool];
      if (!proc) return;
      if (proc.scope === "surface" && !surface) {
        if (!silencioso)
          toast.error(VALIDATION_MESSAGES.ERROR.SELECCIONAR_SUPERFICIE, { toastId: "odo-sup" });
        return;
      }
      dispatchOdo({ type: "apply", tooth, surface, procId: proc.id, estado });
    },
    [soloLectura, tool, estado],
  );

  const aplicarDictado = (acciones) => {
    if (soloLectura || !acciones.length) return;
    dispatchOdo({ type: "applyMany", acciones });
    const ultima = acciones[acciones.length - 1];
    setSel({ tooth: ultima.tooth, surface: ultima.surface });
    // Las piezas dictadas se resaltan unos segundos para que un error se note enseguida.
    setResaltadas([...new Set(acciones.map((a) => a.tooth))]);
    clearTimeout(resaltadoTimer.current);
    resaltadoTimer.current = setTimeout(() => setResaltadas([]), 4000);
    toast.success(
      `${acciones.length} cambio(s) aplicados por voz. Revise el gráfico antes de guardar.`,
    );
  };

  // Revierte el último dictado (un solo paso en el historial) y quita el resaltado.
  const deshacerDictado = () => {
    if (soloLectura || state.origen !== "voz") return;
    dispatchOdo({ type: "undo" });
    clearTimeout(resaltadoTimer.current);
    setResaltadas([]);
  };

  const onSurfaceDown = (e, tooth, surface) => {
    if (e.button !== 0) return;
    setSel({ tooth, surface });
    painting.current = true;
    aplicar(tooth, surface);
  };

  const onSurfaceEnter = (e, tooth, surface) => {
    setHover({ tooth, surface });
    if (
      painting.current &&
      e.buttons === 1 &&
      tool &&
      (tool === "borrar" || PROC_BY_ID[tool]?.scope === "surface")
    ) {
      aplicar(tooth, surface, { silencioso: true });
    }
  };

  const onSurfaceContext = (e, tooth, surface) => {
    e.preventDefault();
    setSel({ tooth, surface });
    if (!soloLectura) dispatchOdo({ type: "erase", tooth, surface });
  };

  const onLabelClick = (tooth) => {
    setSel({ tooth, surface: null });
    if (tool === "borrar" || (tool && PROC_BY_ID[tool]?.scope === "tooth")) aplicar(tooth, null);
  };

  const onKeyDown = (e) => {
    const k = e.key;
    const ctrl = e.ctrlKey || e.metaKey;
    if (ctrl && k.toLowerCase() === "z") {
      e.preventDefault();
      if (!soloLectura) dispatchOdo({ type: e.shiftKey ? "redo" : "undo" });
      return;
    }
    if (ctrl && k.toLowerCase() === "y") {
      e.preventDefault();
      if (!soloLectura) dispatchOdo({ type: "redo" });
      return;
    }
    if (ctrl || e.altKey) return;
    if (k === "Escape") {
      setTool(null);
      setSel(null);
      return;
    }
    const flechas = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];
    if (flechas.includes(k)) {
      e.preventDefault();
      if (!sel) {
        setSel({ tooth: 16, surface: null });
        return;
      }
      const pos = posiciones[sel.tooth];
      if (!pos) return;
      let destino = null;
      if (k === "ArrowLeft" || k === "ArrowRight") {
        const row = rows[pos.row];
        destino = row.teeth[pos.idx + (k === "ArrowLeft" ? -1 : 1)] ?? null;
      } else {
        const r = pos.row + (k === "ArrowUp" ? -1 : 1);
        const row = rows[r];
        if (row) {
          let mejor = null;
          row.teeth.forEach((t, i) => {
            const d = Math.abs(row.slot0 + i - pos.slot);
            if (!mejor || d < mejor.d) mejor = { t, d };
          });
          destino = mejor?.t ?? null;
        }
      }
      if (destino) setSel({ tooth: destino, surface: sel.surface });
      return;
    }
    if (!sel) return;
    const porTecla = { v: "vestibular", m: "mesial", o: "oclusal", d: "distal", l: "lingual" };
    if (porTecla[k.toLowerCase()]) {
      setSel({ tooth: sel.tooth, surface: porTecla[k.toLowerCase()] });
      return;
    }
    if (k === "Enter" || k === " ") {
      e.preventDefault();
      aplicar(sel.tooth, sel.surface);
      return;
    }
    if (k === "Delete" || k === "Backspace") {
      e.preventDefault();
      if (!soloLectura) dispatchOdo({ type: "erase", tooth: sel.tooth, surface: sel.surface });
    }
  };

  // ---- Guardado y versiones ----
  const guardar = async () => {
    if (!persistente || !sinGuardar || guardando) return;
    setGuardando(true);
    try {
      const res = await dispatch(
        guardarOdontograma({
          idHistoriaClinica,
          idCita: idCita || null,
          observaciones: observaciones.trim() || null,
          datos: state.datos,
          eventos: state.eventos.map(
            ({ pieza, superficie, procedimiento, estado: est, accion }) => ({
              pieza,
              superficie,
              procedimiento,
              estado: est,
              accion,
            }),
          ),
        }),
      ).unwrap();
      toast.success(`${VALIDATION_MESSAGES.SUCCESS.ODONTOGRAMA_GUARDADO} (versión ${res.version})`);
      setObservaciones("");
      await cargar();
    } catch (error) {
      toast.error(error?.message || "No se pudo guardar el odontograma");
    } finally {
      setGuardando(false);
    }
  };

  const verVersion = async (v) => {
    // Los cambios sin guardar siguen pendientes mientras se mira otra versión.
    if (actual && v.idOdontograma === actual.idOdontograma) {
      setViewing(null);
      return;
    }
    try {
      const res = await dispatch(getOdontogramaPorId(v.idOdontograma)).unwrap();
      setViewing(res);
    } catch (error) {
      toast.error(error?.message || "No se pudo abrir la versión");
    }
  };

  const volverAActual = () => setViewing(null);

  const editarDesdeVersion = () => {
    if (!viewing) return;
    dispatchOdo({ type: "loadEditable", datos: viewing.datos || {} });
    setViewing(null);
    toast.info(
      `Edite a partir de la versión ${viewing.version} y guarde para crear una versión nueva`,
    );
  };

  // ---- Datos derivados para el panel ----
  const celdasSel = sel ? datos[sel.tooth] || {} : {};
  const hallazgosSel = Object.entries(celdasSel);
  const eventosPieza = useMemo(() => {
    if (!sel) return [];
    const pendientes = [...state.eventos]
      .reverse()
      .filter((e) => e.pieza === sel.tooth)
      .map((e, i) => ({ ...e, key: `p-${i}`, pendiente: true }));
    const guardados = historial
      .filter((e) => e.pieza === sel.tooth)
      .map((e) => ({ ...e, key: `g-${e.idOdontogramaProcedimiento}` }));
    return [...pendientes, ...guardados];
  }, [sel, state.eventos, historial]);

  const procActiva = tool && tool !== "borrar" ? PROC_BY_ID[tool] : null;
  const textoEstado = hover
    ? `Pieza ${hover.tooth} · ${toothName(hover.tooth)} · ${surfaceName(hover.surface)}`
    : sel
      ? `Seleccionada: pieza ${sel.tooth} · ${toothName(sel.tooth)}${sel.surface ? ` · ${surfaceName(sel.surface)}` : ""}`
      : "Elija una herramienta y haga clic en una superficie. Clic derecho: borrar.";

  const renderRow = (row) =>
    row.teeth.map((tooth, i) => (
      <Tooth
        key={tooth}
        tooth={tooth}
        x={slotX(row.slot0 + i)}
        y={row.y + 18}
        arch={row.arch}
        celdas={datos[tooth]}
        selected={sel?.tooth === tooth}
        selectedSurface={sel?.tooth === tooth ? sel.surface : null}
        resaltada={resaltadas.includes(tooth)}
        onSurfaceDown={onSurfaceDown}
        onSurfaceEnter={onSurfaceEnter}
        onSurfaceContext={onSurfaceContext}
        onLabelClick={onLabelClick}
        onLeave={() => setHover(null)}
      />
    ));

  return (
    <div className="odontograma-main">
      <div className="odo-workspace">
        <section className="odo-chart-panel">
          {!persistente && (
            <p className="odo-banner is-info">
              Vista libre: los cambios no se guardan. Para guardar el odontograma ábralo desde una
              consulta.
            </p>
          )}
          {viewing && (
            <div className="odo-banner is-warn">
              <span>
                Viendo la versión {viewing.version} ({fmtFecha(viewing.fecha)}) — solo lectura.
              </span>
              <span className="odo-banner-actions">
                {!readOnly && (
                  <button type="button" className="odo-btn" onClick={editarDesdeVersion}>
                    Editar desde esta versión
                  </button>
                )}
                <button type="button" className="odo-btn" onClick={volverAActual}>
                  Volver a la actual
                </button>
              </span>
            </div>
          )}

          <div className="odo-toolbar" role="toolbar" aria-label="Herramientas del odontograma">
            {PROCEDURES.map((p) => (
              <button
                key={p.id}
                type="button"
                className={`odo-tool${tool === p.id ? " active" : ""}`}
                aria-pressed={tool === p.id}
                disabled={soloLectura}
                title={`${p.name} (${p.code}) — ${p.scope === "tooth" ? "pieza completa" : "por superficie"}`}
                onClick={() => setTool(tool === p.id ? null : p.id)}
              >
                <span
                  className="odo-tool-swatch"
                  style={{ background: ESTADO_COLOR[p.fixed || estado] }}
                />
                {p.name}
                <small>{p.code}</small>
              </button>
            ))}
            <button
              type="button"
              className={`odo-tool is-erase${tool === "borrar" ? " active" : ""}`}
              aria-pressed={tool === "borrar"}
              disabled={soloLectura}
              onClick={() => setTool(tool === "borrar" ? null : "borrar")}
            >
              Borrar
            </button>
          </div>

          <div className="odo-toolbar-row">
            <div className="odo-estado" role="group" aria-label="Estado">
              <span>Estado:</span>
              {["rojo", "azul"].map((e) => (
                <button
                  key={e}
                  type="button"
                  className={`odo-estado-btn${estado === e ? " active" : ""}`}
                  aria-pressed={estado === e}
                  disabled={soloLectura || Boolean(procActiva?.fixed)}
                  onClick={() => setEstado(e)}
                >
                  <i style={{ background: ESTADO_COLOR[e] }} />
                  {e === "rojo" ? "Mal estado / patología" : "Buen estado / realizado"}
                </button>
              ))}
            </div>
            <div className="odo-history-btns">
              <button
                type="button"
                className="odo-btn"
                disabled={soloLectura || !state.past.length}
                onClick={() => dispatchOdo({ type: "undo" })}
                title="Deshacer (Ctrl+Z)"
              >
                ↶ Deshacer
              </button>
              <button
                type="button"
                className="odo-btn"
                disabled={soloLectura || !state.future.length}
                onClick={() => dispatchOdo({ type: "redo" })}
                title="Rehacer (Ctrl+Y)"
              >
                ↷ Rehacer
              </button>
              <label className="odo-check">
                <input
                  type="checkbox"
                  checked={showTemp}
                  onChange={(e) => setShowTemp(e.target.checked)}
                />
                Dentición temporal
              </label>
            </div>
          </div>

          <div
            className="odo-svg-wrap"
            tabIndex={0}
            role="group"
            aria-label="Odontograma. Use las flechas para moverse entre piezas, V M O D L para elegir superficie, Enter para aplicar y Supr para borrar."
            onKeyDown={onKeyDown}
          >
            <svg
              viewBox={`0 0 ${CHART_W} ${height}`}
              className="odo-svg"
              onContextMenu={(e) => e.preventDefault()}
            >
              <rect width={CHART_W} height={height} fill="#ffffff" />
              <line x1={MID_X} y1="4" x2={MID_X} y2={height - 18} className="odo-axis" />
              <line
                x1={MARGIN_X - 8}
                y1={rows.find((r) => r.arch === "lower").y - 3}
                x2={CHART_W - MARGIN_X + 8}
                y2={rows.find((r) => r.arch === "lower").y - 3}
                className="odo-axis"
              />
              {rows.map((row) => (
                <g key={row.id}>{renderRow(row)}</g>
              ))}
              <text x={MARGIN_X} y={height - 4} className="odo-side">
                Derecha del paciente
              </text>
              <text x={CHART_W - MARGIN_X} y={height - 4} textAnchor="end" className="odo-side">
                Izquierda del paciente
              </text>
            </svg>
          </div>

          <p className="odo-status" aria-live="polite">
            {textoEstado}
          </p>

          <div className="odo-legend-row">
            <span>
              <i className="swatch" style={{ background: ESTADO_COLOR.rojo }} /> Rojo: patología o
              mal estado
            </span>
            <span>
              <i className="swatch" style={{ background: ESTADO_COLOR.azul }} /> Azul: buen estado /
              trabajo realizado
            </span>
            <span className="odo-hint">
              Atajos: flechas · V M O D L · Enter · Supr · Ctrl+Z / Ctrl+Y · Esc
            </span>
          </div>

          {!soloLectura && (
            <OdontogramaVoz
              idCita={idCita}
              onAplicar={aplicarDictado}
              onDeshacerDictado={deshacerDictado}
              puedeDeshacerDictado={state.origen === "voz"}
            />
          )}

          {persistente && !readOnly && (
            <div className="odo-save-bar">
              <input
                type="text"
                className="odo-obs"
                maxLength={2000}
                placeholder="Observaciones de esta versión (opcional)"
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                disabled={!sinGuardar || guardando}
              />
              <button
                type="button"
                className="odo-save"
                onClick={guardar}
                disabled={!sinGuardar || guardando || soloLectura}
              >
                {guardando ? "Guardando…" : "Guardar odontograma"}
              </button>
              <span className={`odo-save-state${sinGuardar ? " dirty" : ""}`}>
                {cargando
                  ? "Cargando…"
                  : sinGuardar
                    ? `${state.eventos.length} cambio(s) sin guardar`
                    : actual
                      ? `Versión ${actual.version} · ${fmtFecha(actual.fecha)}${actual.creadoPor ? ` · ${actual.creadoPor}` : ""}`
                      : "Aún no hay odontograma guardado"}
              </span>
            </div>
          )}
        </section>

        <aside className="odo-side-panel">
          <div className="odo-card">
            <p className="odo-card-kicker">Pieza seleccionada</p>
            {sel ? (
              <>
                <h3>
                  {sel.tooth} · {toothName(sel.tooth)}
                </h3>
                <div className="odo-surface-row">
                  {SURFACES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className={`odo-surface-btn${sel.surface === s.id ? " active" : ""}`}
                      onClick={() => setSel({ tooth: sel.tooth, surface: s.id })}
                    >
                      {s.name.split(" ")[0]}
                    </button>
                  ))}
                </div>
                {hallazgosSel.length ? (
                  <ul className="odo-findings">
                    {hallazgosSel.map(([key, cell]) => (
                      <li key={key}>
                        <i style={{ background: ESTADO_COLOR[cell.estado] }} />
                        <span>
                          <strong>{PROC_BY_ID[cell.id]?.code}</strong> {PROC_BY_ID[cell.id]?.name}
                          {key !== "pieza"
                            ? ` · ${surfaceName(key).toLowerCase()}`
                            : " · pieza completa"}
                        </span>
                        {!soloLectura && (
                          <button
                            type="button"
                            className="odo-x"
                            title="Quitar hallazgo"
                            onClick={() =>
                              dispatchOdo({
                                type: "erase",
                                tooth: sel.tooth,
                                surface: key === "pieza" ? null : key,
                              })
                            }
                          >
                            ✕
                          </button>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="odo-muted">Sin hallazgos en esta pieza.</p>
                )}
                {!soloLectura && tool && (
                  <button
                    type="button"
                    className="odo-btn is-block"
                    onClick={() => aplicar(sel.tooth, sel.surface)}
                  >
                    Aplicar {tool === "borrar" ? "borrado" : PROC_BY_ID[tool]?.name.toLowerCase()} a
                    la selección
                  </button>
                )}
              </>
            ) : (
              <p className="odo-muted">
                Haga clic en una pieza para ver sus hallazgos e historial.
              </p>
            )}
          </div>

          <div className="odo-card">
            <p className="odo-card-kicker">Historial de la pieza</p>
            {!sel ? (
              <p className="odo-muted">Seleccione una pieza.</p>
            ) : eventosPieza.length === 0 ? (
              <p className="odo-muted">Sin eventos registrados.</p>
            ) : (
              <ul className="odo-events">
                {eventosPieza.map((e) => (
                  <li key={e.key} className={e.pendiente ? "is-pending" : ""}>
                    <i style={{ background: ESTADO_COLOR[e.estado] || "#94a3b8" }} />
                    <span>
                      {textoEvento(e)}
                      <small>
                        {e.pendiente
                          ? "sin guardar"
                          : `${fmtFecha(e.fecha)} · versión ${e.version}`}
                      </small>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {persistente && (
            <div className="odo-card">
              <p className="odo-card-kicker">Versiones</p>
              {versiones.length === 0 ? (
                <p className="odo-muted">Aún no se ha guardado ninguna versión.</p>
              ) : (
                <ul className="odo-versions">
                  {versiones.map((v) => {
                    const abierta = viewing
                      ? viewing.idOdontograma === v.idOdontograma
                      : actual?.idOdontograma === v.idOdontograma;
                    return (
                      <li key={v.idOdontograma} className={abierta ? "is-open" : ""}>
                        <button type="button" onClick={() => verVersion(v)}>
                          <strong>Versión {v.version}</strong>
                          <small>
                            {fmtFecha(v.fecha)}
                            {v.creadoPor ? ` · ${v.creadoPor}` : ""} · {v.totalEventos} cambio(s)
                          </small>
                          {v.observaciones && <em>{v.observaciones}</em>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
};
