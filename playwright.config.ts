import { existsSync } from 'node:fs';
import { defineConfig, devices } from '@playwright/test';

// WebKit real solo si está instalado (E2E_WEBKIT=1). En este entorno solo hay Chromium:
// se emulan iPhone/iPad por viewport + táctil. Ver docs/DECISIONES.md D-004.
const useWebkit = process.env['E2E_WEBKIT'] === '1';
const chromiumPath = process.env['CHROMIUM_PATH'] ?? (existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined);
const launch = chromiumPath ? { launchOptions: { executablePath: chromiumPath, args: ['--no-sandbox'] } } : {};
const iphone = devices['iPhone 14'];
const ipad = devices['iPad (gen 7)'];
const strip = (d: typeof iphone) => {
  const rest: Record<string, unknown> = { ...d };
  delete rest['defaultBrowserType'];
  return rest as Omit<typeof iphone, 'defaultBrowserType'>;
};

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173', trace: 'off' },
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env['CI'],
  },
  projects: useWebkit
    ? [
        { name: 'iphone-webkit', use: { ...iphone } },
        { name: 'ipad-webkit', use: { ...ipad } },
      ]
    : [
        { name: 'iphone-chromium-emulado', use: { ...strip(iphone), browserName: 'chromium', ...launch } },
        { name: 'ipad-chromium-emulado', use: { ...strip(ipad), browserName: 'chromium', ...launch } },
      ],
});
