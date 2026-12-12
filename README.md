# Yo+ — motor v2 (fase 1)
`engine/`: 103 ejercicios (sin conos), cuestionario de 38 preguntas, perfil, recomendador (afinidad + necesidad + nivel + novedad + exploración + diversidad),
planificador (fases, descarga, pruebas cada 4 semanas, partidos, playlists, check-in, ACWR, cambio de ejercicio, explicaciones), feed y seguridad.
`npm test` → 25 pruebas incl. fuzz de 400 perfiles · `npm run demo`.
Seguridad: entradas validadas (`sanitize.js`), importación que reconstruye y re-verifica todo (`security.js`), invariantes (`verify.js`),
escape HTML y enlaces de YouTube seguros. Recortes de video: `registerClip()` (validado); mientras tanto cada ejercicio trae su búsqueda exacta.
No sustituye a médico, psicólogo ni entrenador.
