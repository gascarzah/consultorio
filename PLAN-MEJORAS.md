# Plan de mejoras — Consultorio monorepo (v2)

Estado base: front JSX + PrimeReact 10 + Tailwind 3; backend Spring Boot 3.4 / Java 21.
Rama típica: `feature/pre-final`. Resolver WIP local (~64 archivos) antes de deps grandes.

## Fase A — Orden (½ día)

1. Revisar diff local (seguridad, consulta, odontograma, `V20` horarios).
2. Commit o stash de lo útil; sacar `backend/bin` del tracking / `.gitignore`.
3. Smoke: API `8080/consultorio/actuator/health` + UI Vite + login.

## Fase B — Completar clínico (3–5 días) — PRIORIDAD

| # | Entrega | Notas |
|---|---------|--------|
| B1 | Dictado que sume y sea editable | **Hecho:** informe usa `VoiceDictationField` (suma texto, editable) |
| B2 | Descargar Word del informe | **Hecho:** botón + `utils/downloadConsultaInformeDocx.js` (`html-to-docx`) |
| B3 | Consulta + historial | **Hecho:** historial con columnas + modal motivo/dx/informe + Word |
| B4 | Odontograma usable | **OK en v2** (SVG/procedimientos); toast unificado a react-toastify |
| B5 | Auth recover cableado | **Hecho:** rutas + Olvide/NuevoPassword con API + link en Login |

## Fase C — Estabilidad (1–2 días)

1. Una sola lib de toasts. **Hecho** (react-toastify).
2. Quitar `@xenova/transformers`. **Hecho.**
3. `console.log` de debug: ya no había en `src`; se redujo ruido en `programacionSlice`.
4. Confirms de borrado unificados. (pendiente)
5. Un solo `npm run dev` (evitar 5173+5174). (manual)

## Fase D — Actualizar librerías

### D1 — Bajo riesgo (½–1 día) — **Hecho (front + Gradle)**

- Front: axios 1.22, vite 8.4, primereact 10.9.9, dayjs, eslint 9.39.5, vitest 4.1.12, react-router-dom 6.30.6, etc.
- Backend: Gradle wrapper → 8.12.1 (Boot sigue en 3.4.13).
- Backend deps (Maven Central): **sin bumps seguros** en Boot 3.4.x — springdoc 2.8.8 (2.8.9+ parent 3.5), mapstruct 1.6.3 (1.7 beta), commons-lang3 3.22.0, lombok-mapstruct-binding 0.2.0, dependency-management 1.1.7 ya al día.

### D2 — API change (1–2 días, PR aparte) — **Hecho**

- Redux Toolkit ^2.16 + react-redux ^9.3.
- jwt-decode ^4 (`import { jwtDecode }`).
- Yup ^1.7 (schemas Formik existentes OK).
- JJWT 0.12.6 + `JwtService` API nueva (`parser/verifyWith/signWith SIG.HS256`). `compileJava` OK.

### D2b — Reemplazar / quitar sin mantenimiento — **Hecho**

- Quitadas: `react-speech-recognition`, `react-switch`, `react-search-autocomplete`, `regenerator-runtime` (+ restos xenova/hot-toast).
- Switch → `src/components/Switch.jsx` (checkbox + Tailwind).
- Búsqueda cliente en cita → `<input list>` + datalist nativo.
- Dictado → `useChromeSpeech` (Web Speech).
- Toasts → `react-toastify` ^11; SweetAlert2 se mantiene para confirmaciones CRUD.
- Calendario: `react-datepicker` ^7 + `react-calendar` ^5; eliminado dead code `react-big-calendar` (localizer/getMessages).
- `date-fns` locale: `import { es } from 'date-fns/locale'`; alias Vite al entry ESM de datepicker (Rolldown).
- Formik: **se queda** (mantenimiento lento; migrar a RHF = ~17 forms, fuera de este ciclo).
- `react-modal` → PrimeReact `Dialog` (consulta/Agregar).
- Backend: sin bumps seguros bajo Boot 3.4 (springdoc 2.8.8 es el último con parent 3.4.x).

### D3 — Majors opcionales (después, uno por PR)

- Spring Boot 3.5 (rama `chore/spring-boot-3.5` como referencia).
- React 19 / Prime 11 / Router 7 / Tailwind 4 — **no juntos**.

## Fase E — No hacer en este ciclo

- Tipado TS masivo del front.
- Sacar PrimeReact.
- Whisper / FastAPI / OnlyOffice.
- Mantener `consultorio-frontend` como segundo canónico.

## Parallelismo (agentes)

- Tareas en **archivos distintos** → varios chats o `/worktree`.
- Mismo archivo (`Agregar.jsx`) → **un solo agente**.
- MCP = herramientas (browser, GitHub, etc.), **no** reemplaza agentes que editan código.

## Criterio de “listo para piloto”

- [ ] Dictado usable en Chrome
- [ ] Word del informe
- [ ] Consulta guardada + historial legible
- [ ] Login + listados CRUD OK tras patches D1
