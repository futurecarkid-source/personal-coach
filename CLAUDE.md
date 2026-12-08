# CLAUDE.md — reglas no negociables (resumen del PROMPT MAESTRO v2.1)

App PWA de desarrollo físico y mental para futbolistas adolescentes (12–17 años). Interfaz en español (Colombia), tuteo.
Identificadores de código en inglés. Nombre y logo configurables SOLO en `brand/` (nombre vacío a propósito).
**Retoma siempre desde `docs/PROGRESS.md`.** Decisiones propias → `docs/DECISIONES.md`.

## Ejecución
1. Trabajo por fases (§11 del prompt). Cada fase termina con una puerta de verificación REAL; commit; siguiente fase. No avanzar con pruebas fallando.
2. No pedir confirmación entre fases. Detenerse solo ante un bloqueo real; anotarlo en PROGRESS.md y seguir con lo posible.
3. Honestidad: nunca escribir "verificado/probado/funciona" sin haberlo ejecutado. `docs/INFORME_FINAL.md` separa: verificado (con comando) / no verificable aquí / límites.
4. No inventar citas ni números científicos. Sin fuente verificable → regla `C` (`CONVENCION`) y a `docs/revision-experta.md`.
5. Cero dependencias externas en ejecución: sin APIs de IA, analytics, CDNs, fuentes remotas, cookies de terceros.
6. Prohibido: escudos/marcas de clubes o federaciones (Real Madrid, FIFA), SF Symbols, assets 3D sin fila en `docs/LICENCIAS_3D.md`, AMASS/HumanML3D/SMPL/Motion-X, texto de cuestionarios con derechos (PAR-Q+), el nombre "11+".
7. Seguridad de menores primero (SR-01…SR-15): 12–17 años; consentimiento adulto; chequeo de salud de 7 preguntas → modo restringido; banderas rojas de dolor; sin pruebas de máximo; sin dietas/calorías/peso/suplementos; sin cabeceo; descanso ≥48 h entre sesiones de fuerza.
8. Calidad > cantidad. El catálogo (≥1 100 ejercicios) se GENERA con taxonomía y pruebas; no se infla. Ejercicio sin animación aprobada ⇒ `animStatus: blocked` ⇒ el motor NO lo programa.
9. El 3D/ilustración se juzga MIRANDO imágenes renderizadas (rúbrica R1–R7, §8.1/§8.0). Sin ceros y ≥80 % o no se publica.

## Arquitectura
- Vite + React + TS estricto. Zustand, Dexie, Zod. HashRouter. CSS plano + variables.
- `src/engine/**` PURO: sin react/dexie/three/window, sin `Date.now()`, `new Date()` sin argumento ni `Math.random()`. Se vigila con `scripts/check-boundaries.ts`.
- Números del motor SOLO desde `knowledge/conventions.json` (nada de números mágicos).
- Fechas `YYYY-MM-DD`; "hoy" se inyecta. PRNG propio con semilla (mulberry32).
- Piel predeterminada de figura: ILUSTRADA 2D (`src/viewer2d`), esqueleto canónico de 22 huesos compartido. Piel 3D con malla = opcional si hay assets aprobados.
- Todo offline tras la primera carga. Datos solo en el dispositivo (IndexedDB). Sin `localStorage` para datos importantes.

## Comandos
`npm run verify` encadena: typecheck → lint → check-boundaries → validate-kb → test → test:property → simulate → build → e2e.
(Los pasos se añaden fase a fase; ver PROGRESS.md.)
