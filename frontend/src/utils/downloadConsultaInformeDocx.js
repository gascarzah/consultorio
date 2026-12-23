import { formatoFecha } from "./fecha";

function textParagraphs(Paragraph, TextRun, text) {
  const value = String(text ?? "").trim();
  if (!value) {
    return [new Paragraph("—")];
  }
  return value.split(/\r\n|\r|\n/).map(
    (line) =>
      new Paragraph({
        children: [new TextRun(line.length ? line : " ")],
      }),
  );
}

function fieldParagraph(Paragraph, TextRun, label, value) {
  return new Paragraph({
    spacing: { after: 80 },
    children: [new TextRun({ text: `${label}: `, bold: true }), new TextRun(String(value || "—"))],
  });
}

/** El backend manda el médico en cita.programacionDetalle.empleado (CitaResponse no tiene empleado). */
export function nombreMedicoDeCita(cita) {
  const empleado = cita?.programacionDetalle?.empleado || cita?.empleado;
  return [empleado?.nombres, empleado?.apellidoPaterno, empleado?.apellidoMaterno]
    .filter(Boolean)
    .join(" ");
}

/**
 * Genera y descarga un .docx del informe de consulta.
 */
export async function downloadConsultaInformeDocx({
  paciente = "",
  documento = "",
  fecha = "",
  medico = "",
  motivo = "",
  diagnostico = "",
  informe = "",
  fileName,
} = {}) {
  const safeName =
    fileName ||
    `informe-${(documento || paciente || "consulta")
      .toString()
      .replace(/\s+/g, "-")
      .slice(0, 40)}-${fecha || "sin-fecha"}.docx`;

  const { Document, Packer, Paragraph, TextRun, HeadingLevel } = await import("docx");

  const doc = new Document({
    sections: [
      {
        children: [
          new Paragraph({
            text: "Informe de consulta",
            heading: HeadingLevel.HEADING_1,
            spacing: { after: 200 },
          }),
          fieldParagraph(Paragraph, TextRun, "Paciente", paciente),
          fieldParagraph(Paragraph, TextRun, "Documento", documento),
          fieldParagraph(Paragraph, TextRun, "Fecha", formatoFecha(fecha) || fecha),
          fieldParagraph(Paragraph, TextRun, "Médico", medico || "—"),
          new Paragraph({
            text: "Motivo",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 280, after: 80 },
          }),
          ...textParagraphs(Paragraph, TextRun, motivo),
          new Paragraph({
            text: "Diagnóstico",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 280, after: 80 },
          }),
          ...textParagraphs(Paragraph, TextRun, diagnostico),
          new Paragraph({
            text: "Informe / Evolución",
            heading: HeadingLevel.HEADING_2,
            spacing: { before: 280, after: 80 },
          }),
          ...textParagraphs(Paragraph, TextRun, informe),
        ],
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = safeName.endsWith(".docx") ? safeName : `${safeName}.docx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
