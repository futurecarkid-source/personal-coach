# Yo+ — motor, animaciones y datos (fase 1 completa)
- `engine/`: **1.436 ejercicios** (`library.js` = base + `lib_tecnico.js` + `lib_fisico.js`), cuestionario de 42 preguntas, perfil + madurez, recomendador, planificador
  (fases, descarga, pruebas cada 4 semanas, partidos, playlists, check-in, ACWR, cobertura semanal mínima), dificultad adaptativa por familia (`skills.js`),
  repaso espaciado (`srs.js`), misiones de partido, detección de estancamiento, temporizador + voz (`timeline.js`), feed con **232 videos reales** (`videos_data.js`) y seguridad.
- `art/`: muñeco 2D de futbolista (`rig.js`, `figure.js`) y **90 animaciones** (`motions_ball.js`, `motions_body.js`, registro en `motions.js`). Cada ejercicio apunta a una (`motion`).
- `brand/`: propuestas de logo. `data/`: videos verificados con oEmbed (sin recortes por segundo).
- `npm test` (≈35 pruebas incl. fuzz de 400 perfiles) · `node art/test_all.js` · `npm run demo`.
No sustituye a médico, psicólogo ni entrenador.

## App web (Yo+)
PWA sin build: `index.html` + `app/` (UI) + `engine/` (algoritmo) + `art/` (animaciones 2D) + `vendor/mediapipe` (análisis de técnica local).
- Probar en local: `python3 -m http.server 8123` y abrir `http://localhost:8123`.
- Publicar: Netlify o GitHub Pages sobre la raíz del repo, sin comando de build (`netlify.toml` incluido).
- Pestañas: Hoy · Plan · Biblioteca (ejercicios, 280 rutinas, Mi técnica con cámara) · Feed · Yo.
- Pruebas: `npm test`, `node art/test_all.js`.
