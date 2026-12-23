import { test, expect } from "@playwright/test";
import {
  cerrarAlerta,
  credencial,
  escribir,
  guardarEstado,
  iniciarGrabacion,
  login,
  logout,
  narrar,
  pausa,
  sufijoLetras,
  terminar,
} from "./apoyo";

const EMAIL_SUPER = "ga@correo.com";
const ID_EMPRESA = "2";

test("super: registra un empleado y su usuario administrador", async ({ browser }) => {
  const g = await iniciarGrabacion(browser, "1-super-registro");
  const { page } = g;
  const sufijo = sufijoLetras();
  const dniAdmin = `7${String(Date.now()).slice(-7)}`;
  const emailAdmin = `admin.e2e${sufijo}@correo.com`;
  try {
    await login(g, EMAIL_SUPER, credencial("E2E_PASS_SUPER"));
    await narrar(g, "super_intro");

    const filtro = page.getByLabel("Filtrar por empresa");
    const narracion = narrar(g, "super_filtro");
    await filtro.selectOption(ID_EMPRESA);
    await pausa(g, 3500);
    await filtro.selectOption("");
    await narracion;

    await page.goto("/dashboard/listar-empleado/agregar-empleado");
    const narracionEmpleado = narrar(g, "super_empleado");
    await escribir(page.locator("#nombres"), "Ana");
    await escribir(page.locator("#apellidoPaterno"), "Administradora");
    await escribir(page.locator("#apellidoMaterno"), `Prueba${sufijo}`);
    await escribir(page.locator("#numeroDocumento"), dniAdmin);
    await escribir(page.locator("#direccion"), "Av. Prueba 123");
    const tipo = page.locator("#idTipoEmpleado");
    await expect(tipo.locator("option")).not.toHaveCount(1);
    const valorTipo = await tipo.locator("option").nth(1).getAttribute("value");
    await tipo.selectOption(valorTipo);
    await page.locator("#idEmpresa").selectOption(ID_EMPRESA);
    await narracionEmpleado;
    await page.getByRole("button", { name: "Registrar Empleado" }).click();
    await cerrarAlerta(page);

    await page.goto("/dashboard/listar-usuario/agregar-usuario");
    const narracionUsuario = narrar(g, "super_usuario");
    await escribir(page.locator("input[name=email]"), emailAdmin);
    await page.locator("select[name=idEmpresa]").selectOption(ID_EMPRESA);
    const opcionEmpleado = page
      .locator("select[name=idEmpleado] option")
      .filter({ hasText: `Prueba${sufijo}` });
    await expect(opcionEmpleado).toHaveCount(1, { timeout: 15000 });
    await page
      .locator("select[name=idEmpleado]")
      .selectOption(await opcionEmpleado.getAttribute("value"));
    await page.locator("select[name=idRol]").selectOption({ label: "ADMIN" });
    await narracionUsuario;
    await page.getByRole("button", { name: "Registrar Usuario" }).click();

    const mensaje = page.locator(".swal2-html-container");
    await expect(mensaje).toContainText("Contraseña temporal", { timeout: 15000 });
    const passwordAdmin = (await mensaje.textContent()).match(
      /Contraseña temporal: (.+?)\. Entréguesela/,
    )?.[1];
    expect(passwordAdmin, "contraseña temporal en la alerta").toBeTruthy();
    guardarEstado({ emailAdmin, passwordAdmin, dniAdmin, sufijo });
    await pausa(g, 2500);
    await cerrarAlerta(page);

    await expect(page.getByText(emailAdmin)).toBeVisible({ timeout: 15000 });
    await narrar(g, "super_fin");
    await logout(g, EMAIL_SUPER);
  } finally {
    await terminar(g);
  }
});
