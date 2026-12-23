import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { expect } from "@playwright/test";

const DIR = path.dirname(fileURLToPath(import.meta.url));
export const AUDIOS = path.join(DIR, "audios");
export const SALIDA = path.join(DIR, "salida");
const ESTADO = path.join(SALIDA, "estado.json");

const guion = JSON.parse(fs.readFileSync(path.join(DIR, "guion.json"), "utf8"));
const duraciones = JSON.parse(fs.readFileSync(path.join(AUDIOS, "manifiesto.json"), "utf8"));

const duracionMs = (clave) => {
  if (!(clave in duraciones))
    throw new Error(`Falta el audio "${clave}": ejecute generar_audios.py`);
  return Math.round(duraciones[clave] * 1000);
};

export function credencial(variable) {
  const valor = process.env[variable];
  if (!valor) throw new Error(`Falta la variable de entorno ${variable}`);
  return valor;
}

export function leerEstado() {
  return fs.existsSync(ESTADO) ? JSON.parse(fs.readFileSync(ESTADO, "utf8")) : {};
}

export function guardarEstado(parcial) {
  fs.mkdirSync(SALIDA, { recursive: true });
  fs.writeFileSync(ESTADO, JSON.stringify({ ...leerEstado(), ...parcial }, null, 2));
}

export const hoyISO = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const hoyDMY = () => hoyISO().split("-").reverse().join("/");

/** Sufijo único solo con letras: los apellidos no admiten dígitos (utils/reglas.js). */
export const sufijoLetras = () =>
  String(Date.now())
    .slice(-6)
    .replace(/\d/g, (d) => "abcdefghij"[d]);

/**
 * Micrófono simulado: getUserMedia devuelve un stream que reproduce el clip indicado en
 * window.__e2eClip. El resto (MediaRecorder, /voz/transcribir, Whisper) es el flujo real.
 */
const MICROFONO_FALSO = () => {
  const devices = navigator.mediaDevices;
  if (!devices) return;
  const original = devices.getUserMedia?.bind(devices);
  devices.getUserMedia = async (restricciones) => {
    if (!restricciones?.audio) return original(restricciones);
    const ctx = new AudioContext({ sampleRate: 48000 });
    await ctx.resume();
    const destino = ctx.createMediaStreamDestination();
    const clave = window.__e2eClip;
    if (clave) {
      const datos = await (await fetch(`/__e2e_audio/${clave}.wav`)).arrayBuffer();
      const fuente = ctx.createBufferSource();
      fuente.buffer = await ctx.decodeAudioData(datos);
      fuente.connect(destino);
      fuente.start(ctx.currentTime + 0.4);
      window.__e2eClipInicio = Date.now() + 400;
    }
    return destino.stream;
  };
};

export async function iniciarGrabacion(browser, nombre) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: path.join(SALIDA, "crudo"), size: { width: 1280, height: 720 } },
    acceptDownloads: true,
    locale: "es-PE",
  });
  await context.addInitScript(MICROFONO_FALSO);
  await context.route("**/__e2e_audio/**", (route) => {
    const archivo = path.join(AUDIOS, path.basename(new URL(route.request().url()).pathname));
    return route.fulfill({ path: archivo, contentType: "audio/wav" });
  });
  const page = await context.newPage();
  return { nombre, context, page, t0: Date.now(), eventos: [] };
}

export async function terminar(g) {
  const video = g.page.video();
  await g.context.close();
  fs.writeFileSync(
    path.join(SALIDA, `linea-${g.nombre}.json`),
    JSON.stringify({ video: video ? await video.path() : null, eventos: g.eventos }, null, 2),
  );
}

/**
 * Programa el audio (y su subtítulo opcional) en la línea de tiempo y resuelve cuando termina de
 * sonar. No se dibuja nada sobre la página: los subtítulos van como pista aparte en el video.
 */
export async function narrar(g, clave) {
  g.eventos.push({ clave, ms: Date.now() - g.t0, texto: guion.clips[clave].texto });
  await g.page.waitForTimeout(duracionMs(clave) + 350);
}

export const pausa = (g, ms) => g.page.waitForTimeout(ms);

export async function escribir(locator, texto) {
  await locator.click();
  await locator.pressSequentially(texto, { delay: 35 });
}

// Raíz de VoiceTextArea: <div> → <div.relative> → <textarea>.
const bloqueDeVoz = (page, idCampo) => page.locator(`textarea#${idCampo}`).locator("xpath=../..");

/** Marca con un borde (sin tapar nada) el campo donde ocurre el dictado; `null` lo quita. */
export async function marcarCampo(g, idCampo, color) {
  await bloqueDeVoz(g.page, idCampo).evaluate((el, c) => {
    el.style.outline = c ? `4px solid ${c}` : "";
    el.style.outlineOffset = c ? "6px" : "";
    el.style.borderRadius = c ? "8px" : "";
    if (c) el.scrollIntoView({ block: "center", behavior: "smooth" });
  }, color);
}

/** Dicta un clip en el campo de voz `idCampo` con el flujo real de Whisper y espera el texto final. */
export async function dictar(g, idCampo, clave) {
  const { page } = g;
  const campo = page.locator(`textarea#${idCampo}`);
  const bloque = bloqueDeVoz(page, idCampo);
  await marcarCampo(g, idCampo, "#ef4444");
  await page.waitForTimeout(600);
  await page.evaluate((c) => {
    window.__e2eClip = c;
    window.__e2eClipInicio = null;
  }, clave);
  await bloque.getByRole("button", { name: "Dictar" }).click();
  await expect(bloque.getByText("Dictando...")).toBeVisible({ timeout: 15000 });
  const inicio = await page.waitForFunction(() => window.__e2eClipInicio, null, { timeout: 10000 });
  g.eventos.push({
    clave,
    ms: (await inicio.jsonValue()) - g.t0,
    texto: `Dictado: "${guion.clips[clave].texto}"`,
  });
  await page.waitForTimeout(duracionMs(clave) + 1200);
  await bloque.getByRole("button", { name: "Detener" }).click();
  await expect(bloque.getByText("Dictado detenido")).toBeVisible({ timeout: 90000 });
  await expect(campo).not.toHaveValue("", { timeout: 5000 });
  await page.evaluate(() => {
    window.__e2eClip = null;
  });
  g.eventos.push({
    ms: Date.now() - g.t0,
    duracionMs: 3000,
    texto: `Transcrito por Whisper: "${await campo.inputValue()}"`,
  });
  await marcarCampo(g, idCampo, "#22c55e");
  await page.waitForTimeout(2500);
  await marcarCampo(g, idCampo, null);
}

export async function cerrarAlerta(page) {
  const boton = page.locator(".swal2-confirm");
  await expect(boton).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(1500);
  await boton.click();
}

export async function login(g, email, password) {
  const { page } = g;
  await page.goto("/");
  await escribir(page.locator("#email"), email);
  await page.locator("#password").fill(password);
  await page.getByRole("button", { name: "Iniciar Sesión" }).click();
  await expect(page).toHaveURL(/\/dashboard/, { timeout: 20000 });
  await page.waitForLoadState("networkidle");
}

export async function logout(g, email) {
  const { page } = g;
  await page.getByRole("button", { name: new RegExp(email.replace(/[.@]/g, "\\$&")) }).click();
  await page.waitForTimeout(800);
  await page.getByRole("button", { name: "Cerrar Sesión" }).click();
  await expect(page).not.toHaveURL(/\/dashboard/, { timeout: 15000 });
  await page.waitForTimeout(1500);
}
