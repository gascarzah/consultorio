import { test, expect } from "@playwright/test";
import {
  cerrarAlerta,
  iniciarGrabacion,
  leerEstado,
  login,
  logout,
  narrar,
  pausa,
  terminar,
} from "./apoyo";

const ID_MEDICO = "3";
const DIAS = [
  "dia-lunes",
  "dia-martes",
  "dia-miercoles",
  "dia-jueves",
  "dia-viernes",
  "dia-sabado",
];

test("admin: programa los días del médico", async ({ browser }) => {
  const { emailAdmin, passwordAdmin } = leerEstado();
  test.skip(!emailAdmin || !passwordAdmin, "Primero debe correr 01-super (crea el administrador)");

  const g = await iniciarGrabacion(browser, "2-admin");
  const { page } = g;
  try {
    await login(g, emailAdmin, passwordAdmin);
    await narrar(g, "admin_intro");

    await page.goto("/dashboard/listar-programacion-detalle/agregar-programacion-detalle");
    const narracion = narrar(g, "admin_programacion");
    const medico = page.locator("select[name=idEmpleado]");
    await expect(medico.locator(`option[value="${ID_MEDICO}"]`)).toHaveCount(1, { timeout: 15000 });
    await medico.selectOption(ID_MEDICO);
    const hoy = new Date().getDay(); // 0 = domingo
    expect(hoy, "el recorrido necesita que hoy sea de lunes a sábado").toBeGreaterThan(0);
    for (const indice of [hoy - 1, hoy].filter((i) => i < DIAS.length)) {
      await page.locator(`label[for=${DIAS[indice]}]`).click();
      await pausa(g, 600);
    }
    await narracion;
    await page.getByRole("button", { name: "Registrar Programacion" }).click();
    await cerrarAlerta(page);

    await narrar(g, "admin_lista");
    await narrar(g, "admin_fin");
    await logout(g, emailAdmin);
  } finally {
    await terminar(g);
  }
});
