# DECISIONES (lo que decidí donde el prompt no especificaba, y por qué)

| ID | Fecha | Decisión | Por qué |
|---|---|---|---|
| D-001 | 2026-12-08 | La app previa "Playr IQ 99" (`index.html`, `manifest.json`, `sw.js`) se movió con `git mv` a `legacy/playr-iq-99/`. No se modificó. | Vite necesita su propio `index.html` en la raíz. No se borra trabajo del usuario. **Riesgo:** si el sitio actual se publica desde la raíz de `main`, fusionar esta rama a `main` cambiaría lo publicado. Decidir antes de fusionar. |
| D-002 | 2026-12-08 | TypeScript 6.0.3 (no 7.0.2). | `typescript-eslint` 8.75 declara peer `typescript <6.1`. Con TS 7 `npm install` falla (ERESOLVE). Se sube a 7 cuando typescript-eslint lo admita. |
| D-003 | 2026-12-08 | Resto de dependencias en la última versión estable del registro, fijadas exactas (Vite 8.4.2, React 19.3.1, Vitest 5.1.2, etc.). | §4.1. |
| D-004 | 2026-12-08 | E2E en **Chromium emulando iPhone 14 / iPad (gen 7)**, no en WebKit. `E2E_WEBKIT=1` activa proyectos WebKit reales en una máquina que lo tenga. | WebKit no se pudo descargar (proxy: `Failed to download WebKit`). **Límite honesto:** comportamientos propios de Safari/iOS no quedan verificados aquí. |
| D-005 | 2026-12-08 | `@playwright/test` 1.65 usa `executablePath: /opt/pw-browsers/chromium` (la revisión preinstalada es de Playwright 1.63). | El entorno lo indica; no reinstalar. |
| D-006 | 2026-12-08 | La CSP se inyecta solo en `vite build` (plugin `inject-csp`). | En desarrollo, React Refresh usa un script en línea que una CSP estricta bloquearía. |
| D-007 | 2026-12-08 | Sin acceso a Hugging Face/Quaternius/CMU ⇒ ruta **Piel A ilustrada 2D** (§8.0) como producto; Piel B (malla) queda como mejora opcional. | Proxy bloquea esos hosts. El prompt (v2.1) lo prevé. |
