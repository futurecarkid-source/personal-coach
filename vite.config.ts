import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { readFileSync } from 'node:fs';

const brand = JSON.parse(readFileSync(new URL('./brand/brand.json', import.meta.url), 'utf8')) as {
  appName: string;
  shortName: string;
  tagline: string;
};
const name = brand.appName || 'Entrenador (demo)';
const shortName = brand.shortName || 'Entrenador';

const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; worker-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";

export default defineConfig({
  base: process.env['BASE_PATH'] ?? './',
  plugins: [
    react(),
    {
      name: 'inject-csp',
      apply: 'build',
      transformIndexHtml: () => [
        { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP }, injectTo: 'head-prepend' },
      ],
    },
    VitePWA({
      registerType: 'prompt',
      injectRegister: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,json,woff2,webp}'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
      manifest: {
        name,
        short_name: shortName,
        description: brand.tagline || 'Entrenamiento físico y mental para futbolistas jóvenes',
        lang: 'es-CO',
        display: 'standalone',
        start_url: './',
        scope: './',
        theme_color: '#060D26',
        background_color: '#040919',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  build: { target: 'es2022', sourcemap: false },
  test: { environment: 'node', include: ['tests/**/*.test.ts'], exclude: ['tests/e2e/**'] },
});
