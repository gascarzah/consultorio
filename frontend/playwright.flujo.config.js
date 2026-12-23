import { defineConfig, devices } from "@playwright/test";

/** Recorrido completo por rol, grabado en video (e2e/flujo). Los archivos corren en orden. */
export default defineConfig({
  testDir: "./e2e/flujo",
  fullyParallel: false,
  workers: 1,
  timeout: 12 * 60 * 1000,
  reporter: "list",
  use: {
    baseURL: "http://localhost:5173",
    launchOptions: {
      slowMo: 120,
      args: ["--autoplay-policy=no-user-gesture-required"],
    },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run dev",
    url: "http://localhost:5173",
    reuseExistingServer: true,
  },
});
