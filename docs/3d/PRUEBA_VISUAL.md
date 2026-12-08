# Prueba visual — Fase 0B (Piel A ilustrada 2D)

Imágenes: `docs/3d/contacto.png` (6 ejercicios × 4 cuadros + 3 vistas) y `docs/3d/plancha.png`.
Se regeneran con `npm run figure:contact` (Chromium + Vite dev server; **no** entra al build).
Revisión hecha mirando las imágenes renderizadas (2026-12-08), 3 iteraciones.

## Puntuación de la rúbrica (§8.1/§8.0; 0–2 por renglón)

| # | Renglón | Pts | Observación |
|---|---|---|---|
| R1 | Silueta con volumen | 1 | Hay hombros/deltoides, cuello, cabeza con mandíbula y cabello, muslos y gemelos con perfil. Pero los contornos se ven **facetados** (bordes casi rectos), el cuádriceps no tiene barrido y los shorts parecen bloques. Aún no se lee "musculoso" con claridad. |
| R2 | Proporciones atléticas | 1 | Proporción general correcta (~1,76 m); relación hombro/cintura entre 1,3 y 1,4 (objetivo ≥1,35, apunta 1,45): no medida con script todavía. |
| R3 | Deformación en articulaciones | 1 | Sin colapsos, pero se ven **costuras/pliegues** en codo y rodilla (segmentos separados con discos). |
| R4 | Aspecto (kit, tonos, sin logos) | 1 | Camiseta azul marino, short blanco con ribete dorado, botas, sin logos ni escudos; 4 tonos de piel definidos (`SKIN_TONES`) pero aún sin selector; falta contorno azul de luz. |
| R5 | Contacto con el suelo | 2 | Prueba automática: ninguna suela cae por debajo de −1,5 cm en las 6 plantillas (60 cuadros c/u); sentadilla sin deslizamiento de pie (< 2 cm). |
| R6 | Mecánica creíble | 1 | Sentadilla, zancada, plancha y tijeras son reconocibles. La **patada del pase a la pared** y el **trote con balón** son pobres (pierna rígida, brazos poco naturales). |
| R7 | Balón | 1 | No atraviesa el cuerpo; el contacto pie-balón no es exacto (el pie "pasa cerca"). Sin física de rebote todavía. |

**Total 8/14 = 57 %. Sin ceros, pero < 80 % ⇒ NO APROBADO.** Fase 0B queda **en curso**.
Ningún clip se publica en la app hasta pasar la rúbrica (§0.1-11).

## Lo que encontraron las pruebas automáticas (y se corrigió)
- La interpolación heredaba ángulos de la clave vecina cuando una clave omitía `footPitchDeg` ⇒ punta del pie a −4/−10 cm del suelo. Regla nueva: un número omitido es neutro (0).
- Plancha: la "cadera en pico" era una rodilla doblada porque los pies quedaban 7 cm cortos del alcance de la pierna.
- Zancada: faltaban cuadros de arco del pie al dar y retirar el paso (penetraba el suelo 1,7 cm).

## Siguiente iteración (para pasar R1, R3, R6, R7)
1. Unir muslo+pantorrilla y brazo+antebrazo en **un solo contorno** con suavizado en la articulación (elimina costuras y facetas); barrido del cuádriceps y gemelo con más muestras (≥14 por segmento).
2. Shorts con forma propia (aberturas de pierna), contorno azul de luz, selector de tono de piel.
3. Medir proporciones por script (hombro/cintura, muslo/rodilla) y subir a umbral.
4. Patada: pierna de golpeo con IK al balón en el instante de contacto (`BallScript`, §8.8) y balón con rebote en pared.
5. Cuando haya assets aprobados en `assets_src/`, probar además la Piel B (§8.2).
