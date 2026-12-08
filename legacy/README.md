# legacy/

Aquí quedó la app anterior **Playr IQ 99** (un solo `index.html` + `manifest.json` + `sw.js`),
movida con `git mv` para conservar el historial. No se borró ni se modificó.

El proyecto nuevo (Vite + React + TypeScript) usa la raíz del repositorio.
Si el sitio actual se publica desde la raíz de `main`, **no fusiones esta rama a `main` sin antes
decidir cómo conservar esa publicación** (ver `docs/DECISIONES.md`, D-001).
