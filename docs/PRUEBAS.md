# Pruebas de la app

> **Importante:** los "usuarios" de este documento son **recorridos automáticos** (un navegador
> controlado por script con reloj simulado). Sus hallazgos son medidas y observaciones heurísticas,
> **no opiniones de personas reales**. Falta probar con adolescentes, padres y entrenadores de verdad.

Resultado de la última corrida: **121 / 121 comprobaciones pasan** (Chromium, 5 tamaños de pantalla).

## 1. Geometría de las 12 animaciones (80 cuadros cada una)
- Figura completa dentro del cuadro 400×480.
- Manos y pies alcanzan su objetivo (error IK < 2 px) y los pies no atraviesan el piso.
- El bucle cierra (primer cuadro = último) y cada cuadro se dibuja en < 1 ms.

## 2. Recorridos simulados
| Persona simulada | Qué hace | Qué se comprueba |
|---|---|---|
| Adolescente en iPhone | Elige "Calentamiento", pausa, reanuda, alarga descanso, salta, abre "?", intenta salir, termina la sesión | Cuenta regresiva, fases, pausa real, confirmación al salir, pantalla final, contador de sesiones |
| Entrenador / padre en iPad | Recorre los 12 ejercicios, activa músculos y modo lento | Cada ejercicio tiene pasos, errores y músculos; ancho máximo en tablet |
| Usuario con "reducir movimiento" | Abre un ejercicio | La figura queda quieta y cambia de pose solo al tocarla |
| Navegación privada | localStorage bloqueado | La app funciona igual |
| Cambio de pestaña/app | Oculta la página en pleno ejercicio | Se pausa sola |

## 3. Pantallas probadas
320×568, 360×640, 390×844, 768×1024 y 844×390 (horizontal): sin desborde horizontal, botones ≥ 44 px
y el reproductor completo (figura, cronómetro y controles) visible sin hacer scroll.

## 4. Errores reales que estas pruebas encontraron (ya corregidos)
1. "Entendido" y "Seguir entrenando" dejaban la sesión **en pausa para siempre**.
2. Botones ♪ / M / ? tapados por el escenario: no se podían tocar.
3. En celular horizontal el cronómetro quedaba fuera de pantalla.
4. Saltos de tijera, sentadilla con salto y zancada tenían piernas que no alcanzaban el piso; la cabeza se salía del cuadro en el salto.
5. Sin valores por defecto, el pie y la figura "saltaban" al reiniciar el bucle (sentadilla, rodillas altas, etc.).
6. Con "reducir movimiento" la figura aún parpadeaba entre dos poses.

## 5. Lo que NO se probó (necesita personas reales)
- Si un adolescente entiende cada ejercicio solo con la figura.
- Corrección técnica de las poses por un entrenador o fisioterapeuta.
- Sonido en iOS/Android reales, wake-lock y comportamiento con la pantalla bloqueada.
- Lectores de pantalla reales (solo se verificaron etiquetas ARIA).
