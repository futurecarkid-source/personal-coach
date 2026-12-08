# PROGRESS — estado por fases

Leyenda: ⬜ pendiente · 🟡 en curso · ✅ hecha · 🟥 bloqueada

| Fase | Contenido | Estado |
|---|---|---|
| 0 | Cimientos (Vite/React/TS, verify, boundaries, tokens, brand, PWA hola) | ✅ |
| 0B | Prueba de concepto de la figura (Piel A ilustrada 2D) | 🟡 |
| 1 | Base de conocimiento + catálogo ≥1 100 | ⬜ |
| 2 | Motor + simulación 5 000 jugadores | ⬜ |
| 3 | Datos (Dexie) y cuestionario | ⬜ |
| 4 | Sistema de diseño y pantallas | ⬜ |
| 5 | Animación (producción) y diagramas | ⬜ |
| 6 | Funciones transversales | ⬜ |
| 7 | PWA offline, rendimiento, despliegue | ⬜ |
| 8 | QA final y entregables | ⬜ |

## Entorno (comprobado el 2026-12-08)
- Node 22.23.5, npm 10.9.9. Registro npm: accesible.
- Bloqueados por el proxy: `huggingface.co`, `quaternius.com`, `mocap.cs.cmu.edu` ⇒ **no hay assets 3D externos**; se sigue por la ruta ilustrada 2D (§8.0, Apéndice E modo celular).
- Chromium + Playwright 1.63 preinstalados. **WebKit: no instalado** (pendiente comprobar si se puede instalar).
- El repo traía una app previa "Playr IQ 99" (`index.html` 9 595 líneas + `manifest.json` + `sw.js`). Movida a `legacy/playr-iq-99/` (D-001).

## Registro
- 2026-12-08 — Lectura completa del prompt maestro; creados `CLAUDE.md`, este archivo; app previa movida a `legacy/`.
- 2026-12-08 — **Fase 0 hecha.** `npm run verify` verde (tipos, lint, fronteras, 5 pruebas unitarias, build PWA, 4 E2E en Chromium emulado iPhone/iPad). WebKit no instalable aquí (D-004). Siguiente: Fase 0B (figura ilustrada).
- 2026-12-08 — **Fase 0B en curso (no aprobada).** Construido: esqueleto canónico + FK + IK de dos huesos (`src/skeleton`), muestreo de guiones con easing, 6 plantillas (tijeras, sentadilla, zancada, plancha, slalom con balón, pase a la pared), dibujante ilustrado 2D (`src/viewer2d`), hoja de contactos con Chromium (`npm run figure:contact`), 20 pruebas unitarias del esqueleto/plantillas. Rúbrica visual **8/14 (57 %) < 80 %**: ver `docs/3d/PRUEBA_VISUAL.md`. Siguiente: pasos de "Siguiente iteración" de ese documento; luego Fase 1.
