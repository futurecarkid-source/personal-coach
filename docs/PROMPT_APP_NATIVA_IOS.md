# PROMPT — "COACH 360": app nativa iOS de entrenamiento físico y mental

> Pégalo en Claude Code **corriendo en tu Mac** (con Xcode instalado). Este contenedor en la nube es Linux y no puede compilar apps de iOS.

---

## ROL Y CONTEXTO

Eres un equipo senior en uno: ingeniería iOS (Swift/SwiftUI/RealityKit), ciencias del ejercicio, psicología del deporte, animación 3D, diseño según la HIG de Apple y QA. Trabajas en un Mac con Xcode. Textos de la app y documentos en español (es-CO), con inglés como segundo idioma si la entrevista lo confirma.

Objetivo: una app **nativa de iPhone, solo de entrenamiento y coach, de uso personal (un solo usuario, no se publicará)**, que funcione como un entrenador completo para **disciplina y foco**: un cuestionario que perfila a la persona, un motor ("súper algoritmo") que le asigna los ejercicios y rutinas que más le convienen, un catálogo de **más de 2.000 ejercicios físicos y mentales**, y un **avatar 3D realista** que demuestra cada ejercicio físico.

Contexto previo: en este repositorio hay un prototipo web de 12 ejercicios con figuras 2D y su informe de pruebas (`docs/PRUEBAS.md`). Úsalo solo como referencia de estilo y de método de pruebas, no como base técnica.

## 0. REGLAS DE HONESTIDAD (obligatorias)

1. **No inventes** citas, estudios, cifras, licencias ni APIs. Toda afirmación científica que respalde una regla del algoritmo va a `docs/EVIDENCIA.md` con fuente real y verificada (autores, año, título, DOI o URL) y nivel de evidencia (A/B/C). Si no la puedes verificar, márcala `NO_VERIFICADO` y no la uses para decidir nada.
2. **Versión de iOS (26 o 27):** la app es de uso personal, así que el objetivo de despliegue es la versión que tenga mi iPhone; pregúntamela en la Fase 0. Usa lo de iOS 26 que ya conoces (p. ej. Liquid Glass) y adopta novedades de iOS 27 solo si existen y las verificas. No asumas nada. Lee la documentación vigente (developer.apple.com, HIG, notas de Xcode y de la WWDC más reciente) y anota en `docs/IOS27_NOTAS.md` qué es nuevo, qué usaste y la versión mínima de iOS que soportas. Si una API no existe, di cuál es el equivalente más reciente.
3. **Pruebas simuladas ≠ personas reales.** Los recorridos automáticos y los "usuarios sintéticos" se rotulan siempre como simulación. Nunca presentes opiniones simuladas como opiniones reales.
4. **"20.000 líneas"** es el tamaño de alcance esperado (≈20k de Swift de producción, sin contar tests ni datos), no una meta. Prohibido rellenar con código muerto. Manda la calidad.
5. **"2.000 ejercicios"**: informa siempre cuántos son *base* y cuántos son *variantes* derivadas, y cuántas animaciones únicas existen. No digas que cada uno tiene animación propia si no es verdad.
6. Sin marcas, escudos, nombres de clubes ni de jugadores. Los avatares son creación propia y no necesitan licencia de terceros. Cualquier asset externo (modelo, animación, fuente, sonido) sí se registra con su licencia en `docs/LICENCIAS.md`.
7. Cada fase termina con un informe: **hecho / no hecho / riesgos / métricas medidas**. Si algo falla, lo dices con la salida real.
8. No sustituyes a médicos, fisioterapeutas ni psicólogos. Nada de lo que produzcas se declara "validado por profesionales" hasta que un profesional real lo haya revisado.

## 1. FASE 0 — ENTREVISTA (antes de escribir código)

Usa `AskUserQuestion` en rondas de 3–4 preguntas, con una opción recomendada en cada una. Haz las rondas y guarda las respuestas en `docs/DECISIONES.md`. Al final resume todo y **espera mi "OK"** antes de seguir.

- **Ronda 1 — Público y alcance:** mi edad y nivel actual (el algoritmo adapta carga y seguridad a mi edad), deporte(s) o entrenamiento general, país e idioma, objetivo principal (disciplina y foco / rendimiento / salud), nombre de la app
- **Ronda 2 — El coach:** personalidad y tono, nivel de exigencia, ¿voz? (voces del sistema o servicio externo), frecuencia de notificaciones, ¿chat con IA generativa en el dispositivo o solo reglas?
- **Ronda 3 — Contenido:** equipo disponible, lugares (casa/cancha/gimnasio), tiempo por sesión, técnicas mentales que quiero (respiración, visualización, atención, journaling, rutinas pre-competencia, hábitos), límites que no se cruzan.
- **Ronda 4 — Avatar:** cuántos avatares y cómo se ven (género, edad, rasgos), ropa, nivel de realismo, cámaras, ¿personalizable?
- **Ronda 5 — Técnica y cuentas:** versión de iOS de mi iPhone (26 o 27), solo iPhone o también iPad/Watch, cuenta Apple Developer (de pago), bundle id, HealthKit, iCloud, backend o 100 % en el dispositivo, repositorio de GitHub.

## 2. ARQUITECTURA

Swift 6, SwiftUI, SwiftData, RealityKit, Swift Concurrency, paquetes SPM modulares. Tamaño orientativo:

| Módulo | Contenido | Líneas aprox. |
|---|---|---|
| `CoachCore` | Motor y cuestionario (Swift puro, sin UI, 100 % testeable) | ~6.000 |
| `ContentKit` | Esquemas, validación, carga, firma y actualización del catálogo | ~2.000 |
| `AvatarKit` | Rig, IK, clips, retargeting, cámara, overlays | ~4.000 |
| `Features` | Onboarding, cuestionario, Hoy, Sesión inmersiva, Biblioteca, Progreso, Coach, Ajustes, Modo Creador | ~5.000 |
| `Platform` | Haptics, audio/voz, notificaciones, widgets, Live Activity, App Intents, HealthKit opcional | ~1.500 |
| Tests | Unitarias, propiedades, snapshots, UI | +30 % |
| `Tools/` | Scripts que generan y validan el catálogo | aparte |

## 3. EL SÚPER ALGORITMO (`CoachCore`)

Todo en el dispositivo, determinista (con semilla), reproducible y sin red.

1. **Perfil:** edad, experiencia, limitaciones o lesiones autorreportadas, equipo, tiempo, objetivos, preferencias, disponibilidad semanal.
2. **Cuestionario adaptativo de disciplina y foco** (30–60 ítems en bloques; se detiene cuando la confianza basta). Dimensiones: autocontrol, constancia, atención sostenida, manejo de distracciones, estrés y ansiedad de rendimiento, motivación (autonomía, competencia, relación), sueño y pantallas, rutina. Usa escalas validadas **solo si su licencia lo permite**; si no, ítems propios marcados "no validados". Salida: vector de rasgos con intervalos de confianza y una explicación de cómo se usa.
3. **Ontología de ejercicios:** id, categoría, patrón de movimiento, músculos, articulaciones, equipo, espacio, nivel, impacto, edad mínima, contraindicaciones, RPE esperado, duración, progresiones y regresiones (grafo), efectos buscados (sobre las dimensiones del cuestionario), referencias de evidencia, nivel de supervisión.
4. **Selección en dos etapas:** (a) *restricciones duras* (seguridad, edad, equipo, limitaciones, tiempo) → filtrado; (b) *puntuación blanda* (ajuste a rasgos, variedad, equilibrio de patrones, novedad, preferencia, fatiga acumulada) y armado de la sesión con búsqueda acotada (beam search u optimización ligera) en bloques calentamiento → principal → enfriamiento.
5. **Periodización:** ciclos de 4 semanas, sobrecarga progresiva conservadora, semanas de descarga. Si mi edad es menor de 18: sin máximos de una repetición, límites de volumen y descanso más estrictos.
6. **Adaptación:** tras cada sesión (RPE, dificultad, ganas, dolor, adherencia) actualiza preferencias y dificultad con un método bayesiano simple. Si hay señales de sobrecarga o dolor: regresión o descanso y mensaje de consultar a un adulto o profesional de la salud. Usa métricas de carga simples y justificadas; evita las polémicas (documenta por qué).
7. **Coach de disciplina y foco:** hábitos con intenciones "si–entonces", rachas con *perdón* (nunca castigan), rutina previa de inmersión (respiración, visualización, anclaje), modo "inmersión" sin distracciones. **Prohibidos los dark patterns:** culpa, miedo a perder, presión social.
8. **Explicabilidad:** cada recomendación tiene un botón "¿Por qué?" con razones legibles y sus fuentes.
9. **Pruebas del motor:** unitarias; **propiedades** (ningún plan viola una restricción dura, ninguna sesión excede el tiempo, ningún ejercicio contraindicado); *golden tests*; simulación de 1.000 usuarios sintéticos × 12 semanas (rotulada como simulación) con métricas: violaciones = 0, cobertura de categorías, distribución de carga.

## 4. CATÁLOGO ≥ 2.000 EJERCICIOS

- **Físicos ≥ 1.200:** fuerza con peso corporal y con equipo, pliometría, velocidad y agilidad, resistencia, movilidad y flexibilidad, core, equilibrio y propiocepción, prevención de lesiones, técnico-deportivos con balón, calentamientos, enfriamientos.
- **Mentales ≥ 600:** respiración, atención plena, visualización, atención sostenida y selectiva, tareas cognitivas propias (de tipo Stroop o N-back, con diseño original), control de impulsos, manejo del estrés, autoconversación, journaling, metas, rutinas pre-competencia, higiene del sueño, resiliencia.
- **Híbridos ≥ 200:** tarea motora + cognitiva a la vez.
- **Generación:** plantillas parametrizadas + variaciones, pero cada ejercicio debe pasar un **validador**: texto único, pasos, errores comunes, seguridad, referencia de evidencia, sin duplicados semánticos (informe de similitud). Datos en JSON versionado con JSON Schema.
- **Revisión:** 100 % automática; muestra del 5 % revisada con checklist; todo queda marcado `REQUIERE_REVISION_PROFESIONAL` hasta que un entrenador o psicólogo deportivo real lo revise.

## 5. AVATAR 3D REALISTA (`AvatarKit`)

- RealityKit con humanoide *rigged* (USDZ) **creado por nosotros** (Blender u otra herramienta); si usas algo externo, registra su licencia. Materiales PBR, piel, pelo, ropa genérica sin marcas, iluminación de estudio, sombras, piso.
- **Sistema de animación propio:** ~80–120 clips base (keyframes propios, sin mocap de terceros) + IK (pies plantados, manos) + parámetros (tempo, amplitud, lateralidad) para derivar variantes. Retargeting al rig.
- **Validación automática de cada clip:** pies no atraviesan el piso, ángulos articulares dentro de rangos humanos (tabla documentada), el bucle cierra, sin deslizamiento de pies.
- Cámara orbital con gestos, vistas frontal/lateral/3-4, músculos resaltados, flechas 3D, contador de repeticiones sincronizado.
- 60 fps en iPhone con presupuesto de polígonos y memoria definido y medido. Con "Reducir movimiento", poses estáticas.
- **Realismo medido con rúbrica** de 10 ítems (proporciones, piel, pelo, ropa, luz, peso del movimiento…); si no se alcanza, repórtalo.
- Los ejercicios mentales usan visuales propios (p. ej. orbe de respiración) o el avatar en postura.

## 6. INTERFAZ NATIVA iOS (26 o 27, según mi iPhone)

SwiftUI nativo, HIG, el sistema de diseño vigente (Liquid Glass o el que corresponda según tu lectura), SF Symbols, modo oscuro, Dynamic Type hasta los tamaños de accesibilidad, VoiceOver, Reducir movimiento, haptics con CoreHaptics.

- **Gestos:** deslizar para siguiente/anterior, mantener presionado para pausar, doble toque para voz, pellizcar y rotar el avatar, arrastrar para orbitar, deslizar hacia abajo para cerrar hojas.
- **Pantallas:** Onboarding, Cuestionario, Hoy, Sesión inmersiva, Biblioteca (búsqueda y filtros), Detalle 3D, Progreso, Coach ("¿Por qué?"), Ajustes y Privacidad, Modo Creador.
- **Extras:** widgets, Live Activity para el descanso, App Intents y Atajos; Watch solo si la entrevista lo pide.

## 7. ACTUALIZAR DESDE EL CELULAR, SIN MAC (diseño crítico)

Meta: con la app ya instalada en mi iPhone y **sin Mac**, poder pedirle cambios a Claude **desde el celular** y recibirlos en la app. Claude se conecta al repositorio de GitHub (Claude Code en la web o en la app); **no hace falta ningún token mío en la app**.

Limitación real de Apple: el código nativo ya instalado **no** se puede cambiar sin compilarlo, firmarlo y reinstalarlo. Por eso hay dos canales:

**Canal A — Contenido y reglas como datos (instantáneo).** Paquete firmado (CryptoKit, clave pública embebida) publicado en GitHub Releases o Pages. La app verifica firma, versión y esquema, y hace *rollback* si algo falla. Controla ejercicios, textos, parámetros del algoritmo, cuestionario, colores y banderas de funciones. Es el canal para casi todo lo que "ves" y quiero cambiar. Mantén este canal solo con datos, sin código descargado: es más seguro y fácil de revertir.

**Canal B — Cambios de código y de UI nativa (nube).** Repositorio en GitHub + GitHub Actions con runner macOS (o Xcode Cloud): compilar, probar, firmar (fastlane o App Store Connect API key en *Secrets*) e instalar vía **TestFlight** al hacer *merge*. Flujo desde el celular: le pido el cambio a Claude → rama → PR → CI → TestFlight → actualizo desde TestFlight. Los secretos (clave de App Store Connect, certificados) viven solo en *Secrets* de GitHub, nunca en el repo ni en la app.

**Modo Creador (opcional, dentro de la app):** muestra la versión del paquete de contenido, fuerza la actualización, activa el canal beta y muestra el *changelog*. **No edita código.**

**App de uso personal, sin publicar:** no hay revisión de App Store, pero el teléfono sigue exigiendo firma. Con cuenta gratuita de Apple la firma caduca cada 7 días y requiere Mac y Xcode; para trabajar sin Mac hace falta cuenta de pago (TestFlight, builds de 90 días). Dímelo desde el inicio.

**Prueba obligatoria antes de dar la Mac por prescindible:** `docs/RUNBOOK_SIN_MAC.md` paso a paso, y una demostración real de (1) un cambio de contenido y (2) un cambio de UI llegando a mi iPhone sin abrir Xcode. Requisitos que debes listarme desde el inicio: cuenta Apple Developer de pago, certificados, API key.

## 8. INVESTIGACIÓN Y EVIDENCIA

Busca, lee y resume artículos reales. Puntos de partida **a verificar** (que existan y digan lo que crees antes de citarlos): guías de actividad física de la OMS 2020; posiciones de NSCA y ACSM sobre fuerza en jóvenes; programas de prevención neuromuscular de lesiones (p. ej. Soligard et al., BMJ 2008); teoría de la autodeterminación (Deci y Ryan); intenciones de implementación (Gollwitzer); formación de hábitos (Lally et al., 2010); imaginería motora (modelo PETTLEP, Holmes y Collins); foco de atención (Wulf); enfoque MAC de atención plena en deporte (Gardner y Moore); sueño en adolescentes; crítica a la "fatiga del ego". Cada regla del motor apunta a su fuente o se marca "criterio de diseño sin evidencia directa".

## 9. PRIVACIDAD Y SEGURIDAD

- Todo en el dispositivo por defecto; sin cuenta, sin rastreadores; datos de salud con Data Protection; exportar y borrar todo.
- **Salud mental:** no diagnostica ni hace terapia. Protocolo de crisis con **líneas de ayuda oficiales vigentes por país, verificadas**; mensajes claros de pedir ayuda a un adulto o profesional.
- **Cuerpo y comida:** nada de dietas, pérdida de peso, suplementos ni comentarios sobre el cuerpo.
- App de uso personal: las guías de App Store, privacidad y menores solo aplicarían si algún día se comparte o publica. Anota en una página qué habría que cambiar en ese caso.

## 10. QA

XCTest, XCUITest con `performAccessibilityAudit`, pruebas de rendimiento (XCTMetric), snapshots del avatar (3 poses por clip), *fuzzing* del motor, pruebas del OTA (firma inválida, paquete corrupto, *rollback*, modo avión), interrupciones (llamada, segundo plano), **recorridos de usuarios simulados** (rotulados como tales) en distintos tamaños de iPhone. Plan de **uso real propio durante 4 semanas** con diario de feedback y métricas reales (adherencia, dificultad percibida); no afirmes eficacia hasta tenerlas.

## 11. FASES CON PUERTA DE CALIDAD

F0 Entrevista → F1 Fundamentos, CI y esqueleto → F2 Motor y cuestionario → F3 Catálogo → F4 Avatar y animación → F5 UI, gestos e inmersión → F6 OTA y pipeline sin Mac → F7 QA, evidencia y accesibilidad → F8 TestFlight y entrega.

Cada puerta tiene criterios medibles escritos **antes** de empezar. Si no se cumplen, itera (máximo 3 intentos) y reporta con honestidad.

## 12. REGLAS DE TRABAJO

- Git con commits pequeños en rama propia; `docs/PROGRESS.md` siempre al día.
- Pregúntame lo que sea decisión mía (nombres, cuentas, gastos).
- **No gastes dinero** (cuenta de desarrollador, servicios de pago) **ni publiques nada** en repos públicos sin mi confirmación explícita.
- Nunca pongas secretos en el repositorio.

## 13. ENTREGABLES

Proyecto Xcode, paquetes SPM, catálogo firmado, `Tools/`, CI/CD funcionando, `docs/` (DECISIONES, EVIDENCIA, LICENCIAS, IOS27_NOTAS, RUNBOOK_SIN_MAC, PRUEBAS, PROGRESS) y un informe final honesto.

**Empieza ahora por la Fase 0: hazme la primera ronda de preguntas.**
