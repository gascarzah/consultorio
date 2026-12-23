import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";
import {
  SALIDA,
  credencial,
  dictar,
  iniciarGrabacion,
  leerEstado,
  login,
  logout,
  marcarCampo,
  narrar,
  pausa,
  terminar,
} from "./apoyo";

const EMAIL_MEDICO = "pepe@correo.com";

test("médico: atiende la consulta dictando por voz", async ({ browser }) => {
  const { apellidoMaterno } = leerEstado();
  test.skip(!apellidoMaterno, "Primero debe correr 03-secretaria (crea el paciente y la cita)");

  const g = await iniciarGrabacion(browser, "4-medico");
  const { page } = g;
  try {
    await login(g, EMAIL_MEDICO, credencial("E2E_PASS_DEMO"));
    await narrar(g, "med_intro");
    await narrar(g, "med_dashboard");

    await page.goto("/dashboard/listar-historia-clinica");
    await page.waitForLoadState("networkidle");
    await narrar(g, "med_hc");

    await page.goto("/dashboard/listar-consulta");
    const fila = page.locator("tr", { hasText: apellidoMaterno });
    await expect(fila).toBeVisible({ timeout: 15000 });
    await narrar(g, "med_consultas");
    await fila.getByRole("link", { name: "Registrar Consulta" }).click();
    await expect(page.locator("textarea#motivo-consulta")).toBeVisible({ timeout: 15000 });
    await narrar(g, "med_pantalla");

    // Dónde ocurre el reconocimiento de voz.
    await marcarCampo(g, "motivo-consulta", "#ef4444");
    await narrar(g, "med_voz_donde");
    await narrar(g, "med_dicta_intro");
    await dictar(g, "motivo-consulta", "med_dicta_motivo");
    await narrar(g, "med_post_motivo");
    await dictar(g, "diagnostico-consulta", "med_dicta_diagnostico");

    // Odontograma: varios hallazgos dictados, un error, deshacer/rehacer y guardado.
    await page.getByRole("button", { name: "Odontograma", exact: true }).click();
    await expect(page.locator("textarea#odontograma-comando")).toBeVisible({ timeout: 15000 });
    const grafico = page.getByRole("group", { name: /^Odontograma\. Use las flechas/ });
    const verGrafico = () =>
      grafico.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "smooth" }));
    const aplicar = page.getByRole("button", { name: /Aplicar \d+ hallazgo/ });
    const aplicarYVer = async () => {
      await expect(aplicar).toBeEnabled();
      await aplicar.click();
      await verGrafico();
      await pausa(g, 3500);
    };

    await verGrafico();
    await narrar(g, "med_odonto");

    await narrar(g, "med_odonto_ej1");
    await dictar(g, "odontograma-comando", "med_dicta_odonto");
    await narrar(g, "med_odonto_aplica");
    await aplicarYVer();

    for (const [ejemplo, clip] of [
      ["med_odonto_ej2", "med_dicta_odonto2"],
      ["med_odonto_ej3", "med_dicta_odonto3"],
      ["med_odonto_ej4", "med_dicta_odonto4"],
    ]) {
      await narrar(g, ejemplo);
      await dictar(g, "odontograma-comando", clip);
      await pausa(g, 1500);
      await aplicarYVer();
    }

    await narrar(g, "med_odonto_error");
    await dictar(g, "odontograma-comando", "med_dicta_odonto_error");
    await expect(page.getByText(/No es una pieza válida|No se reconoció/)).toBeVisible();
    await expect(aplicar).toBeDisabled();
    await narrar(g, "med_odonto_error_fin");
    await page.getByRole("button", { name: "Descartar" }).click();

    await verGrafico();
    const narracionDeshacer = narrar(g, "med_odonto_deshacer");
    await pausa(g, 1000);
    await page.getByRole("button", { name: /Deshacer/ }).click();
    await pausa(g, 1500);
    await page.getByRole("button", { name: /Rehacer/ }).click();
    await narracionDeshacer;

    const narracionGuardar = narrar(g, "med_odonto_guardar");
    await page.getByRole("button", { name: "Guardar odontograma" }).click();
    await expect(page.getByText(/Versión \d+ ·/).first()).toBeVisible({ timeout: 15000 });
    await verGrafico();
    await narracionGuardar;
    await pausa(g, 2000);

    // Informe dictado y Word.
    await page.getByRole("button", { name: "Informe", exact: true }).click();
    await expect(page.locator("textarea#informe-consulta")).toBeVisible({ timeout: 15000 });
    await narrar(g, "med_informe");
    await dictar(g, "informe-consulta", "med_dicta_informe");
    const narracionWord = narrar(g, "med_word");
    const [descarga] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("button", { name: "Descargar Word" }).click(),
    ]);
    fs.mkdirSync(SALIDA, { recursive: true });
    await descarga.saveAs(path.join(SALIDA, `informe-${apellidoMaterno}.docx`));
    await narracionWord;

    const registrar = page.getByRole("button", { name: "Registrar Consulta" });
    await registrar.evaluate((el) => el.scrollIntoView({ block: "center", behavior: "smooth" }));
    await narrar(g, "med_registrar");
    await registrar.click();
    await expect(page).toHaveURL(/listar-consulta/, { timeout: 15000 });
    await expect(page.locator("tr", { hasText: apellidoMaterno })).toContainText("Atendido", {
      timeout: 15000,
    });
    await narrar(g, "med_atendida");
    await narrar(g, "med_fin");
    await logout(g, EMAIL_MEDICO);
  } finally {
    await terminar(g);
  }
});
