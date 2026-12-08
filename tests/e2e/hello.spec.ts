import { expect, test } from '@playwright/test';

test('abre, muestra el aviso de seguridad, y no hace peticiones externas', async ({ page, baseURL }) => {
  const external: string[] = [];
  page.on('request', (r) => {
    const u = new URL(r.url());
    if (u.origin !== new URL(baseURL!).origin && !r.url().startsWith('data:') && !r.url().startsWith('blob:'))
      external.push(r.url());
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Tu entrenador de bolsillo' })).toBeVisible();
  await expect(page.getByText('no reemplaza a un médico')).toBeVisible();
  await expect(page.getByText('Tu nombre aquí')).toBeVisible();
  expect(external).toEqual([]);
});

test('el manifiesto es válido y está enlazado', async ({ page, request }) => {
  await page.goto('/');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href).toBeTruthy();
  const res = await request.get('/' + href!.replace(/^\.?\//, ''));
  const m = await res.json();
  expect(m.display).toBe('standalone');
  expect(m.lang).toBe('es-CO');
  expect(m.icons.length).toBeGreaterThanOrEqual(3);
});
