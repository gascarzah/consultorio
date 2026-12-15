function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function multilineToHtml(text) {
  return escapeHtml(text).replace(/\r\n|\r|\n/g, "<br/>");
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

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8" /></head>
<body>
  <h1>Informe de consulta</h1>
  <p><strong>Paciente:</strong> ${escapeHtml(paciente)}</p>
  <p><strong>Documento:</strong> ${escapeHtml(documento)}</p>
  <p><strong>Fecha:</strong> ${escapeHtml(fecha)}</p>
  <p><strong>Médico:</strong> ${escapeHtml(medico || "—")}</p>
  <hr />
  <h2>Motivo</h2>
  <p>${multilineToHtml(motivo) || "—"}</p>
  <h2>Diagnóstico</h2>
  <p>${multilineToHtml(diagnostico) || "—"}</p>
  <h2>Informe / Evolución</h2>
  <p>${multilineToHtml(informe) || "—"}</p>
</body>
</html>`;

  // Carga diferida: html-to-docx rompe el arranque de Vite si se importa en el bundle inicial.
  const HTMLtoDOCX = (await import("html-to-docx")).default;
  const blob = await HTMLtoDOCX(html, null, {
    table: { row: { cantSplit: true } },
    footer: true,
    pageNumber: true,
  });

  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = safeName.endsWith(".docx") ? safeName : `${safeName}.docx`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
