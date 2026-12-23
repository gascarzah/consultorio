import { test } from "@playwright/test";
import { credencial, iniciarGrabacion, login, logout, narrar, pausa, terminar } from "./apoyo";

const EMAIL_SUPER = "ga@correo.com";

test("super: revisa las métricas del dictado por voz", async ({ browser }) => {
  const g = await iniciarGrabacion(browser, "5-super-metricas");
  try {
    await login(g, EMAIL_SUPER, credencial("E2E_PASS_SUPER"));
    await narrar(g, "cierre_intro");
    await g.page.goto("/dashboard/metricas-voz");
    await g.page.waitForLoadState("networkidle");
    await narrar(g, "cierre_metricas");
    await pausa(g, 2000);
    await logout(g, EMAIL_SUPER);
  } finally {
    await terminar(g);
  }
});
