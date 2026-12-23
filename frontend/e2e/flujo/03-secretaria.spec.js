import { test, expect } from "@playwright/test";
import {
  cerrarAlerta,
  credencial,
  dictar,
  escribir,
  guardarEstado,
  hoyDMY,
  iniciarGrabacion,
  login,
  logout,
  narrar,
  pausa,
  terminar,
} from "./apoyo";

const EMAIL_SECRETARIA = "mery@correo.com";
const DNI_MEDICO = "41181761";

test("secretaria: registra un paciente dictando por voz y le agenda una cita", async ({
  browser,
}) => {
  const sufijo = String(Date.now()).slice(-6);
  const dniPaciente = `6${String(Date.now()).slice(-7)}`;
  const apellidoMaterno = `Prueba${sufijo}`;

  const g = await iniciarGrabacion(browser, "3-secretaria");
  const { page } = g;
  try {
    await login(g, EMAIL_SECRETARIA, credencial("E2E_PASS_DEMO"));
    await narrar(g, "sec_intro");

    await page.goto("/dashboard/listar-historia-clinica/agregar-historia-clinica");
    const narracion = narrar(g, "sec_hc");
    await escribir(page.locator("#numeroDocumento"), dniPaciente);
    await escribir(page.locator("#nombres"), "Lucía");
    await escribir(page.locator("#apellidoPaterno"), "Ramos");
    await escribir(page.locator("#apellidoMaterno"), apellidoMaterno);
    await escribir(page.locator("#celular"), "987654321");
    await narracion;
    await dictar(g, "alergia", "sec_dicta_alergia");
    await dictar(g, "motivo", "sec_dicta_motivo");
    await narrar(g, "sec_hc_guardar");
    await page.getByRole("button", { name: "Registrar historia clínica" }).click();
    await cerrarAlerta(page);
    guardarEstado({ dniPaciente, apellidoMaterno });

    await page.goto("/dashboard/listar-cita/agregar-cita");
    const narracionCita = narrar(g, "sec_cita");
    const medico = page.locator("#numeroDocumento");
    await expect(medico.locator(`option[value="${DNI_MEDICO}"]`)).toHaveCount(1, {
      timeout: 15000,
    });
    await medico.selectOption(DNI_MEDICO);
    const dia = page.locator("#idProgramacionDetalle option").filter({ hasText: hoyDMY() }).first();
    await expect(dia).toBeAttached({ timeout: 15000 });
    await page.locator("#idProgramacionDetalle").selectOption(await dia.getAttribute("value"));
    const horarios = page.locator("#idHorario option");
    await expect(horarios.nth(1)).toBeAttached({ timeout: 15000 });
    await page.locator("#idHorario").selectOption(await horarios.nth(1).getAttribute("value"));
    await escribir(
      page.getByPlaceholder("Buscar por apellido, nombre o documento..."),
      apellidoMaterno,
    );
    await page.getByRole("button", { name: new RegExp(apellidoMaterno) }).click();
    await narracionCita;
    await page.getByRole("button", { name: "Registrar Cita" }).click();
    await cerrarAlerta(page);

    await expect(page.getByText(apellidoMaterno).first()).toBeVisible({ timeout: 15000 });
    const narracionAgenda = narrar(g, "sec_agenda");
    await pausa(g, 3000);
    await page.goto("/dashboard/listar-agenda");
    await narracionAgenda;
    await pausa(g, 2000);
    await logout(g, EMAIL_SECRETARIA);
  } finally {
    await terminar(g);
  }
});
