# Contrato del muñeco 2D (rig) — Yo+
Vista lateral (de perfil), mirando a la derecha (`facing:1`). Unidades en cm de un chico de 14 años (~165 cm). El renderizador convierte a píxeles.
Longitudes: muslo 40, pierna(tibia) 39, pie 23 (talón→punta), tronco 50 (cadera→hombros), cuello+cabeza 28, brazo 27, antebrazo 25.
Los ángulos son GRADOS. Cualquier campo ausente = pose neutral de pie.

## Pose
| campo | significado |
|---|---|
| `rot` | rotación de TODO el cuerpo alrededor de la cadera. 0 = de pie. +90 = cuerpo horizontal con la cabeza hacia adelante (plancha/flexión). -90 = horizontal con la cabeza atrás. 180 = cabeza abajo |
| `trunk` | inclinación del tronco respecto a la vertical del cuerpo (+ = adelante) |
| `head` | inclinación de la cabeza respecto al tronco (+ = mirando abajo) |
| `sN`,`eN` | brazo CERCANO (el que se ve delante): hombro = ángulo del brazo desde "colgando" (+ = hacia adelante/arriba, 180 = vertical arriba); codo = flexión 0..150 (el antebrazo sube hacia adelante) |
| `sF`,`eF` | brazo LEJANO (detrás del cuerpo, más oscuro) |
| `hN`,`kN`,`aN` | pierna CERCANA: cadera = ángulo del muslo desde "colgando" (+ = hacia adelante); rodilla = flexión 0..150 (la tibia se dobla hacia ATRÁS del muslo); tobillo = ángulo del pie respecto a la tibia (0 = pie en ángulo recto, + = punta arriba, - = punta abajo) |
| `hF`,`kF`,`aF` | pierna LEJANA |
| `lift` | altura en el aire (cm) sobre el suelo. 0 = pisando |
| `x` | desplazamiento horizontal del cuerpo en el escenario (cm, + = adelante). Rango útil −80..80 |
| `yaw` | (opcional, solo render) giro del cuerpo sobre su eje vertical en grados: 0 = de perfil mirando adelante, 90 = de frente (silueta comprimida), 180 = mirando atrás, 360 = vuelta completa. En motions con yaw todas las keys lo definen y el cierre de bucle puede sumar múltiplos de 360 |
| `ball` | `{x,y,spin?}` cm respecto al punto del suelo bajo la cadera (x adelante, y arriba). `null` = sin balón |

**Auto-suelo (obligatorio en el rig):** `solveGround(pose)` calcula la posición de TODAS las articulaciones (cinemática directa) y traslada el cuerpo en vertical para que el punto más bajo (pie, mano, rodilla, espalda, cabeza) toque el suelo (y=0) + `lift`. Así nunca flota ni se hunde y las planchas, puentes y sentadillas se ven bien sin calcular alturas a mano.

## Motion (animación)
```js
{ id, dur /*segundos por ciclo*/, loop: true,
  keys: [ { t: 0..1, pose: {...parciales}, ease?: 'inOut'|'linear'|'in'|'out' } ... ],   // t=0 y t=1 deben coincidir si loop
  props: [ { type:'wall'|'goal'|'marks'|'rope'|'mat'|'bench'|'hill'|'wallTarget', x, ... } ],   // utilería del escenario
  scroll: 0|1 /* 1 = el suelo/marcas se desplazan (carreras, conducción) */ }
```
API pública en `art/rig.js`: `solveGround(pose)`, `mirrorPose(pose)` (intercambia N/F para zurdos), `samplePose(motion, tNorm)` (interpola con easing y suavizado cíclico), `mirrorMotion(motion)`.
Cada motion debe ser **anatómicamente creíble**: ritmo real del gesto, pies apoyados, contrapeso de brazos, el balón sigue un camino lógico (se pega al pie en una conducción, rebota en pared, etc.).
Los motions se registran con `export const MOTIONS = { id: motion }` en su archivo; los ids válidos están en `art/motion_ids.js`.

## Renderizado (`art/figure.js`)
`renderFigure(pose, { kit?: { shirt, shorts, socks, boots, accent, number }, skin?, hair?, scale?, props?, showGround?, shadow? }) → string SVG` (viewBox fijo, p. ej. `0 0 480 360`, suelo en y≈300).
Debe verse como una SILUETA HUMANA real, NO palitos: torso con hombros y cadera, cuello, cabeza con cabello, muslos/pantorrillas/brazos con volumen que se afina (cintura, rodilla, tobillo), manos y pies/guayos con tacos, camiseta con mangas y número, pantaloneta suelta, medias largas (caña) con franja, sombras sutiles para la pierna/brazo lejano (más oscuro), sombra en el suelo. Paleta por defecto: camiseta naranja (#FF7A1A), pantaloneta negra (#111), medias negras con franja naranja, guayos grises/negros, piel neutra, cabello oscuro. La pierna/brazo LEJANOS se dibujan primero (más oscuros), luego tronco, luego los CERCANOS.


## Balón y ayudas visuales
Balón plano: círculo #FFFFFF, contorno #D9D9D9, sombra suave en el suelo (sin paneles). `renderMotionFrame(motion, t, { guides = true, ghost = false })`: `guides` dibuja estela tenue del balón (o del pie principal) y una flecha de dirección (remates, pases, carreras, saltos); `ghost` superpone la pose siguiente al 25 % de opacidad. `view:'front'` no está implementado.
