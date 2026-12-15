import { VALIDATION_MESSAGES } from "../../utils/ValidationMessages";
import { useMemo, useState } from "react";
import "./Odontograma.css";
import { toast } from "react-toastify";

const UPPER_TEETH = [18, 17, 16, 15, 14, 13, 12, 11, 21, 22, 23, 24, 25, 26, 27, 28];
const LOWER_TEETH = [48, 47, 46, 45, 44, 43, 42, 41, 31, 32, 33, 34, 35, 36, 37, 38];
const WISDOM = new Set([18, 28, 38, 48]);

const TOOTH_NAMES = {
  18: "Tercer molar superior derecho",
  17: "Segundo molar superior derecho",
  16: "Primer molar superior derecho",
  15: "Segundo premolar superior derecho",
  14: "Primer premolar superior derecho",
  13: "Canino superior derecho",
  12: "Incisivo lateral superior derecho",
  11: "Incisivo central superior derecho",
  21: "Incisivo central superior izquierdo",
  22: "Incisivo lateral superior izquierdo",
  23: "Canino superior izquierdo",
  24: "Primer premolar superior izquierdo",
  25: "Segundo premolar superior izquierdo",
  26: "Primer molar superior izquierdo",
  27: "Segundo molar superior izquierdo",
  28: "Tercer molar superior izquierdo",
  48: "Tercer molar inferior derecho",
  47: "Segundo molar inferior derecho",
  46: "Primer molar inferior derecho",
  45: "Segundo premolar inferior derecho",
  44: "Primer premolar inferior derecho",
  43: "Canino inferior derecho",
  42: "Incisivo lateral inferior derecho",
  41: "Incisivo central inferior derecho",
  31: "Incisivo central inferior izquierdo",
  32: "Incisivo lateral inferior izquierdo",
  33: "Canino inferior izquierdo",
  34: "Primer premolar inferior izquierdo",
  35: "Segundo premolar inferior izquierdo",
  36: "Primer molar inferior izquierdo",
  37: "Segundo molar inferior izquierdo",
  38: "Tercer molar inferior izquierdo",
};

const PROCEDURES = [
  { id: "caries", name: "Caries", code: "CD", color: "#ef4444", surfaces: true },
  { id: "restoration", name: "Restauración", code: "R", color: "#3b82f6", surfaces: true },
  { id: "crown", name: "Corona", code: "CMC", color: "#2563eb", surfaces: false },
  { id: "root_canal", name: "Endodoncia", code: "TC", color: "#0ea5e9", surfaces: false },
  { id: "missing", name: "Ausente", code: "DEX", color: "#1d4ed8", surfaces: false },
  { id: "extraction", name: "Extracción", code: "EX", color: "#111827", surfaces: false },
  { id: "fracture", name: "Fractura", code: "FR", color: "#dc2626", surfaces: true },
  { id: "sealant", name: "Sellante", code: "S", color: "#38bdf8", surfaces: true },
  { id: "implant", name: "Implante", code: "IM", color: "#06b6d4", surfaces: false },
];

const SURFACES = [
  { id: "vestibular", name: "Vestibular" },
  { id: "mesial", name: "Mesial" },
  { id: "oclusal", name: "Oclusal" },
  { id: "distal", name: "Distal" },
  { id: "lingual", name: "Lingual" },
];

const DEMO_PLAN = {
  title: "Rehabilitación sector posterior",
  status: "Aprobado",
  date: "2 sep 2026",
  phases: [
    {
      name: "Fase 1 · Control de infección y restauraciones",
      items: [
        { id: "p1", label: "Consulta y evaluación", price: 80, status: "done" },
        { id: "p2", label: "Radiografía panorámica", price: 90, status: "done" },
        { id: "p3", label: "Profilaxis y destartraje", price: 140, status: "done" },
        { id: "p4", label: "Resina compuesta (2 caras)", tooth: 26, faces: "OM", price: 150, status: "pending" },
        { id: "p5", label: "Resina compuesta (1 cara)", tooth: 46, faces: "D", price: 120, status: "pending" },
      ],
    },
    {
      name: "Fase 2 · Rehabilitación pieza 36",
      items: [
        { id: "p6", label: "Perno de fibra de vidrio", tooth: 36, price: 500, status: "pending" },
        { id: "p7", label: "Corona de zirconio", tooth: 36, price: 1350, status: "pending" },
      ],
    },
  ],
  totals: { plan: 2430, done: 310, paid: 130, owed: 180 },
};

function toothKind(n) {
  const u = n % 10;
  if (u === 8) return "wisdom";
  if (u === 7 || u === 6) return "molar";
  if (u === 5 || u === 4) return "premolar";
  if (u === 3) return "canine";
  return "incisor";
}

/** Ángulos a lo largo del arco (rad). Superior: de izquierda a derecha por arriba. */
function archLayout(teeth, cx, cy, rx, ry, a0, a1) {
  const n = teeth.length;
  return teeth.map((tooth, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const a = a0 + (a1 - a0) * t;
    const x = cx + rx * Math.cos(a);
    const y = cy + ry * Math.sin(a);
    // Tangente del arco → rotación del diente (eje largo tangencial)
    const rot = (a * 180) / Math.PI + 90;
    return { tooth, x, y, rot, a };
  });
}

function formatMoney(n) {
  return `S/ ${Number(n).toLocaleString("es-PE", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/** Siluetas oclusales dibujadas a mano (viewBox local ~32×36, origen centrado). */
function ToothDrawing({ kind, fill, stroke, selected }) {
  const sw = selected ? 2.2 : 1.35;
  const fissure = "#111827";

  if (kind === "incisor") {
    return (
      <g>
        <path
          d="M-7.5,-14 C-8.5,-6 -8.2,8 -7,13 C-4,15.5 4,15.5 7,13 C8.2,8 8.5,-6 7.5,-14 C4,-16 -4,-16 -7.5,-14 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
        <path d="M-2,-10 C-1,0 -1,8 -1.5,12 M2,-10 C1,0 1,8 1.5,12" fill="none" stroke={fissure} strokeWidth="0.7" opacity="0.35" />
      </g>
    );
  }

  if (kind === "canine") {
    return (
      <g>
        <path
          d="M0,-16 C5,-12 8,-4 8,6 C8,12 4,15.5 0,16 C-4,15.5 -8,12 -8,6 C-8,-4 -5,-12 0,-16 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
        <path d="M0,-12 L0,12 M-3,-2 C0,2 3,-2" fill="none" stroke={fissure} strokeWidth="0.75" opacity="0.4" />
      </g>
    );
  }

  if (kind === "premolar") {
    return (
      <g>
        <path
          d="M-9,-13 C-11,-4 -11,6 -9,13 C-4,16 4,16 9,13 C11,6 11,-4 9,-13 C4,-16 -4,-16 -9,-13 Z"
          fill={fill}
          stroke={stroke}
          strokeWidth={sw}
        />
        <path
          d="M-4,-8 C0,-3 4,-8 M-4,8 C0,3 4,8 M0,-10 L0,10 M-6,0 L6,0"
          fill="none"
          stroke={fissure}
          strokeWidth="0.85"
          opacity="0.55"
        />
      </g>
    );
  }

  // molar / wisdom — superficie oclusal con fisuras
  return (
    <g>
      <path
        d="M-12,-14 C-14,-5 -14,6 -12,13 C-6,16.5 6,16.5 12,13 C14,6 14,-5 12,-14 C6,-17 -6,-17 -12,-14 Z"
        fill={fill}
        stroke={stroke}
        strokeWidth={sw}
      />
      <path
        d="M-6,-9 C0,-4 6,-9 M-6,9 C0,4 6,9 M-8,0 Q0,3 8,0 M0,-11 L0,11 M-5,-5 Q0,0 5,-5 M-5,5 Q0,0 5,5"
        fill="none"
        stroke={fissure}
        strokeWidth="0.9"
        opacity="0.55"
      />
    </g>
  );
}

export const Odontograma = () => {
  const [selectedTooth, setSelectedTooth] = useState(null);
  const [activeSurface, setActiveSurface] = useState(null);
  const [focusedPlanItem, setFocusedPlanItem] = useState(null);
  const [procedures, setProcedures] = useState({});

  // Arcos: en SVG y+ baja. Superior pasa por arriba (sin ~ -90° / 270°).
  const upper = useMemo(
    () => archLayout(UPPER_TEETH, 400, 250, 292, 168, Math.PI * 0.92, Math.PI * 2.08),
    []
  );
  const lower = useMemo(
    () => archLayout(LOWER_TEETH, 400, 470, 285, 165, Math.PI * 1.08, -Math.PI * 0.08),
    []
  );

  const handleToothClick = (toothNumber) => {
    setSelectedTooth(toothNumber);
    setActiveSurface(null);
    setFocusedPlanItem(null);
  };

  const handlePlanItemClick = (item) => {
    setFocusedPlanItem(item.id);
    if (item.tooth) {
      setSelectedTooth(item.tooth);
      setActiveSurface(null);
    }
  };

  const handleProcedureClick = (procedureId) => {
    if (!selectedTooth) {
      toast.error(VALIDATION_MESSAGES.ERROR.SELECCIONAR_DIENTE);
      return;
    }
    const procedure = PROCEDURES.find((p) => p.id === procedureId);
    if (procedure.surfaces && !activeSurface) {
      toast.error(VALIDATION_MESSAGES.ERROR.SELECCIONAR_SUPERFICIE);
      return;
    }
    setProcedures((prev) => {
      const cur = prev[selectedTooth] || {};
      if (!procedure.surfaces) {
        return { ...prev, [selectedTooth]: { full: procedureId } };
      }
      return { ...prev, [selectedTooth]: { ...cur, [activeSurface]: procedureId } };
    });
  };

  const getFill = (tooth) => {
    const data = procedures[tooth];
    if (!data) return WISDOM.has(tooth) ? "#BFDFFF" : "#FFFFFF";
    if (data.full === "missing" || data.full === "extraction") return "#E5E7EB";
    if (data.full === "crown") return "#DBEAFE";
    if (Object.values(data).some((id) => id === "caries" || id === "fracture")) return "#FECACA";
    if (Object.values(data).some((id) => ["restoration", "sealant", "root_canal"].includes(id))) {
      return "#BFDBFE";
    }
    return WISDOM.has(tooth) ? "#BFDFFF" : "#FFFFFF";
  };

  const getCodes = (tooth) => {
    const data = procedures[tooth];
    if (!data) return [];
    const codes = [];
    Object.entries(data).forEach(([surface, id]) => {
      const p = PROCEDURES.find((x) => x.id === id);
      if (!p) return;
      if (surface === "full" || !codes.includes(p.code)) codes.push(p.code);
    });
    return [...new Set(codes)];
  };

  const renderTooth = (pos, isUpper) => {
    const { tooth, x, y, rot } = pos;
    const selected = selectedTooth === tooth;
    const wisdom = WISDOM.has(tooth);
    const kind = toothKind(tooth);
    const fill = getFill(tooth);
    const stroke = selected ? "#16A34A" : "#111827";
    const codes = getCodes(tooth);
    const absent = procedures[tooth]?.full === "missing" || procedures[tooth]?.full === "extraction";
    const labelOffset = isUpper ? -28 : 30;
    const codeOffset = isUpper ? 26 : -22;
    const scale = kind === "molar" || kind === "wisdom" ? 1.05 : kind === "premolar" ? 0.92 : 0.82;

    return (
      <g
        key={tooth}
        className={`odo-tooth ${selected ? "is-selected" : ""}`}
        transform={`translate(${x} ${y})`}
        onClick={() => handleToothClick(tooth)}
        style={{ cursor: "pointer" }}
      >
        <title>{`Pieza ${tooth} · ${TOOTH_NAMES[tooth]}`}</title>
        {selected && (
          <rect
            x={-20}
            y={-22}
            width={40}
            height={44}
            rx={6}
            fill="none"
            stroke="#22C55E"
            strokeWidth={2}
          />
        )}
        <g transform={`rotate(${rot}) scale(${scale})`}>
          <ToothDrawing kind={kind === "wisdom" ? "molar" : kind} fill={fill} stroke={stroke} selected={selected} />
          {absent && (
            <>
              <line x1={-12} y1={-12} x2={12} y2={12} stroke="#2563EB" strokeWidth={2.4} />
              <line x1={12} y1={-12} x2={-12} y2={12} stroke="#2563EB" strokeWidth={2.4} />
            </>
          )}
        </g>
        <text
          x={0}
          y={labelOffset}
          textAnchor="middle"
          className={`odo-num ${wisdom ? "is-wisdom" : ""}`}
        >
          {wisdom ? `(${tooth})` : tooth}
        </text>
        {codes.length > 0 && (
          <text x={0} y={codeOffset} textAnchor="middle" className="odo-code">
            {codes.join("·")}
          </text>
        )}
      </g>
    );
  };

  const selectedPlanItems = DEMO_PLAN.phases
    .flatMap((p) => p.items)
    .filter((item) => item.tooth === selectedTooth);

  return (
    <div className="odontograma-main">
      <div className="odo-workspace">
        <section className="odo-chart-panel">
          <div className="odo-legend">
            {PROCEDURES.map((procedure) => (
              <button
                key={procedure.id}
                type="button"
                className="odo-legend-item"
                onClick={() => handleProcedureClick(procedure.id)}
              >
                <span className="odo-legend-swatch" style={{ background: procedure.color }} />
                {procedure.name}
              </button>
            ))}
          </div>

          <div className="odo-status-legend">
            <span><i className="swatch red" /> Rojo: patología o mal estado</span>
            <span><i className="swatch blue" /> Azul: buen estado / trabajo hecho</span>
          </div>

          <div className="odo-svg-wrap">
            <svg viewBox="0 0 800 720" className="odo-svg" role="img" aria-label="Odontograma">
              <rect width="800" height="720" fill="#FFFFFF" />

              <text x="28" y="42" className="odo-title">Odontograma</text>

              {/* Ejes */}
              <line x1="400" y1="55" x2="400" y2="680" stroke="#111827" strokeWidth="2.5" />
              <line x1="55" y1="360" x2="745" y2="360" stroke="#111827" strokeWidth="2.5" />

              {/* Paladar */}
              <path
                d="M210 250
                   C240 140, 560 140, 590 250
                   C560 300, 240 300, 210 250 Z"
                fill="#F4A7A0"
                opacity="0.92"
              />
              {/* Rugas palatinas */}
              <path
                d="M360 195 C370 175, 390 175, 400 195
                   M400 195 C410 175, 430 175, 440 195
                   M370 210 C385 190, 400 190, 400 210
                   M400 210 C400 190, 415 190, 430 210
                   M380 225 C395 208, 405 208, 420 225"
                fill="none"
                stroke="#E8D5D0"
                strokeWidth="3.5"
                strokeLinecap="round"
              />
              <text x="400" y="255" textAnchor="middle" className="odo-anatomy">Paladar</text>

              {/* Lengua */}
              <path
                d="M275 455
                   C300 520, 500 520, 525 455
                   C490 545, 310 545, 275 455 Z"
                fill="none"
                stroke="#9CA3AF"
                strokeWidth="7"
                strokeLinejoin="round"
              />
              <path
                d="M290 465
                   C315 515, 485 515, 510 465
                   C480 530, 320 530, 290 465 Z"
                fill="#E5E7EB"
              />
              <text x="400" y="505" textAnchor="middle" className="odo-anatomy">Lengua</text>

              <text x="58" y="210" className="odo-side">izquierda</text>
              <text x="700" y="210" className="odo-side">derecha</text>

              <text x="28" y="295" className="odo-wisdom-note">muela de juicio</text>
              <text x="665" y="295" className="odo-wisdom-note">muela de juicio</text>
              <text x="28" y="455" className="odo-wisdom-note">muela de juicio</text>
              <text x="665" y="455" className="odo-wisdom-note">muela de juicio</text>

              {/* Indicador Nº pieza cerca del canino 13 */}
              <g transform="translate(250 95)">
                <text x="0" y="0" className="odo-pieza-label">Nº pieza</text>
                <path d="M55 2 L78 18" stroke="#64748B" strokeWidth="1.2" fill="none" />
                <path d="M74 14 L78 18 L72 20" fill="#64748B" />
              </g>

              {upper.map((p) => renderTooth(p, true))}
              {lower.map((p) => renderTooth(p, false))}
            </svg>
          </div>

          {selectedTooth && (
            <div className="odo-selected-card">
              <div className="odo-selected-head">
                <h3>Pieza {selectedTooth} · {TOOTH_NAMES[selectedTooth]}</h3>
                <div className="odo-surface-row">
                  {SURFACES.map((surface) => (
                    <button
                      key={surface.id}
                      type="button"
                      className={`odo-surface-btn ${activeSurface === surface.id ? "active" : ""}`}
                      onClick={() => setActiveSurface(surface.id)}
                    >
                      {surface.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="odo-selected-body">
                {procedures[selectedTooth] ? (
                  <ul>
                    {Object.entries(procedures[selectedTooth]).map(([surface, procedureId]) => {
                      const procedure = PROCEDURES.find((p) => p.id === procedureId);
                      return (
                        <li key={`${surface}-${procedureId}`}>
                          <strong>{procedure?.code}</strong> {procedure?.name}
                          {surface !== "full"
                            ? ` · ${SURFACES.find((s) => s.id === surface)?.name?.toLowerCase()}`
                            : ""}
                        </li>
                      );
                    })}
                  </ul>
                ) : (
                  <p className="odo-muted">Sin hallazgos registrados en esta pieza.</p>
                )}
                {selectedPlanItems.length > 0 && (
                  <div className="odo-plan-link">
                    En el plan:{" "}
                    {selectedPlanItems.map((item) => (
                      <span key={item.id}>
                        {item.label}
                        {item.faces ? ` · ${item.faces}` : ""} — {formatMoney(item.price)} —{" "}
                        {item.status === "done" ? "realizado" : "pendiente"}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        <aside className="odo-plan-panel">
          <div className="odo-plan-header">
            <div>
              <p className="odo-plan-kicker">Plan de tratamiento</p>
              <h3>{DEMO_PLAN.title}</h3>
            </div>
            <span className="odo-plan-badge">{DEMO_PLAN.status} · {DEMO_PLAN.date}</span>
          </div>

          {DEMO_PLAN.phases.map((phase) => (
            <div key={phase.name} className="odo-plan-phase">
              <h4>{phase.name}</h4>
              <ul>
                {phase.items.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      className={`odo-plan-item ${item.status} ${
                        focusedPlanItem === item.id || selectedTooth === item.tooth ? "is-active" : ""
                      }`}
                      onClick={() => handlePlanItemClick(item)}
                    >
                      <div className="odo-plan-item-main">
                        <span className="odo-plan-item-label">{item.label}</span>
                        {(item.tooth || item.faces) && (
                          <span className="odo-plan-item-meta">
                            {item.tooth ? `Pieza ${item.tooth}` : ""}
                            {item.faces ? ` · ${item.faces}` : ""}
                          </span>
                        )}
                      </div>
                      <div className="odo-plan-item-side">
                        <span className="odo-plan-price">{formatMoney(item.price)}</span>
                        <span className={`odo-plan-status ${item.status}`}>
                          {item.status === "done" ? "✓" : "Pendiente"}
                        </span>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="odo-plan-totals">
            <div><span>Total del plan</span><strong>{formatMoney(DEMO_PLAN.totals.plan)}</strong></div>
            <div><span>Realizado</span><strong>{formatMoney(DEMO_PLAN.totals.done)}</strong></div>
            <div><span>Pagado</span><strong>{formatMoney(DEMO_PLAN.totals.paid)}</strong></div>
            <div className="odo-plan-owed">
              <span>Debe (realizado − pagado)</span>
              <strong>{formatMoney(DEMO_PLAN.totals.owed)}</strong>
            </div>
            <button type="button" className="odo-plan-pay-btn">Registrar pago</button>
          </div>
        </aside>
      </div>
    </div>
  );
};
