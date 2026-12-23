// Mezcla la narración y los dictados (audios/) en el video de cada rol según su línea de tiempo.
// Los subtítulos no van en el video: quedan como .srt aparte (videos/subtitulos), para cargarlos a mano.
// Uso: node e2e/flujo/montar-videos.mjs   (ffmpeg en el PATH o en la variable FFMPEG)
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const SALIDA = path.join(DIR, "salida");
const VIDEOS = path.join(DIR, "videos");
const FFMPEG = process.env.FFMPEG || "ffmpeg";
const duraciones = JSON.parse(fs.readFileSync(path.join(DIR, "audios", "manifiesto.json"), "utf8"));

const tiempoSrt = (ms) => {
  const p = (n, l = 2) => String(Math.floor(n)).padStart(l, "0");
  return `${p(ms / 3600000)}:${p((ms / 60000) % 60)}:${p((ms / 1000) % 60)},${p(ms % 1000, 3)}`;
};

function escribirSrt(eventos, destino) {
  const lineas = eventos
    .filter((e) => e.texto)
    .map((e) => ({
      desde: Math.max(0, e.ms),
      hasta: Math.max(0, e.ms) + (e.duracionMs ?? Math.round((duraciones[e.clave] ?? 3) * 1000)),
      texto: e.texto,
    }))
    .sort((a, b) => a.desde - b.desde);
  lineas.forEach((l, i) => {
    if (lineas[i + 1] && l.hasta > lineas[i + 1].desde) l.hasta = lineas[i + 1].desde;
  });
  const srt = lineas
    .map((l, i) => `${i + 1}\n${tiempoSrt(l.desde)} --> ${tiempoSrt(l.hasta)}\n${l.texto}\n`)
    .join("\n");
  fs.writeFileSync(destino, srt, "utf8");
}

fs.mkdirSync(path.join(VIDEOS, "subtitulos"), { recursive: true });
const lineas = fs.readdirSync(SALIDA).filter((f) => /^linea-.+\.json$/.test(f));
if (!lineas.length) {
  console.error("No hay líneas de tiempo en", SALIDA, "- ejecute primero las pruebas.");
  process.exit(1);
}

for (const archivo of lineas.sort()) {
  const nombre = archivo.slice("linea-".length, -".json".length);
  const { video, eventos } = JSON.parse(fs.readFileSync(path.join(SALIDA, archivo), "utf8"));
  if (!video || !fs.existsSync(video)) {
    console.warn(`${nombre}: no se encontró el video, se omite`);
    continue;
  }
  // En subcarpeta: junto al video con el mismo nombre, VLC y otros reproductores lo cargan solos.
  const srt = path.join(VIDEOS, "subtitulos", `${nombre}.srt`);
  escribirSrt(eventos, srt);

  const conAudio = eventos.filter((e) => e.clave);
  const args = ["-y", "-loglevel", "error", "-i", video];
  const filtros = [];
  conAudio.forEach((e, i) => {
    args.push("-i", path.join(DIR, "audios", `${e.clave}.wav`));
    filtros.push(`[${i + 1}:a]adelay=${Math.max(0, e.ms)}:all=1[a${i}]`);
  });
  args.push("-map", "0:v");
  if (conAudio.length) {
    const mezcla = conAudio.map((_, i) => `[a${i}]`).join("");
    filtros.push(`${mezcla}amix=inputs=${conAudio.length}:normalize=0:duration=longest[aout]`);
    args.push("-filter_complex", filtros.join(";"), "-map", "[aout]");
  }
  args.push("-c:v", "libx264", "-preset", "veryfast", "-crf", "23", "-pix_fmt", "yuv420p");
  args.push("-c:a", "aac", "-b:a", "160k");
  const destino = path.join(VIDEOS, `${nombre}.mp4`);
  args.push(destino);
  const r = spawnSync(FFMPEG, args, { stdio: "inherit" });
  if (r.status !== 0) {
    console.error(`${nombre}: ffmpeg terminó con código ${r.status}`);
    process.exitCode = 1;
    continue;
  }
  console.log(`${nombre}: ${destino}`);
}
