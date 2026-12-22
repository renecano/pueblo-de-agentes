import { expect, test, type Page } from '@playwright/test';
import { Mundo } from '../src/sim/mundo.js';

const listo = async (page: Page, ruta: string) => {
  const errores: string[] = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  page.on('console', (m) => m.type() === 'error' && errores.push(m.text()));
  await page.goto(ruta);
  await expect(page.locator('#carga')).toBeHidden({ timeout: 20_000 });
  return errores;
};
const tick = async (page: Page) => Number((await page.locator('#reloj').getAttribute('data-tick'))!.split('.')[1]);

test('abre en vivo y el tiempo avanza', async ({ page }) => {
  const errores = await listo(page, '/');
  await expect(page.locator('#estado')).toContainText('En vivo');
  await expect(page.locator('.vecino')).toHaveCount(18);
  await expect(page.locator('#resumen li').first()).toBeVisible();
  const antes = await tick(page);
  await expect.poll(() => tick(page), { timeout: 8000 }).toBeGreaterThan(antes);
  expect(errores).toEqual([]);
});

test('el navegador y Node llegan al mismo pueblo', async ({ page }) => {
  await listo(page, '/');
  const huella = await page.evaluate(() => new (window as never as { sanNunca: { Mundo: typeof Mundo } }).sanNunca.Mundo(2).hasta(20_000).huella());
  expect(huella).toBe(new Mundo(2).hasta(20_000).huella());
});

test('seguir a un vecino muestra su cabeza, y se puede soltar con Escape', async ({ page }) => {
  const errores = await listo(page, '/?m=1.9000');
  await page.getByRole('tab', { name: 'Vecinos' }).click();
  await page.getByRole('button', { name: /Chayo Rentería/ }).last().click();
  const ficha = page.getByRole('region', { name: 'Ficha del vecino' });
  await expect(ficha.getByRole('heading', { name: 'Chayo Rentería' })).toBeVisible();
  await expect(ficha.getByRole('heading', { name: 'Qué recuerda' })).toBeVisible();
  await expect(page).toHaveURL(/#chayo$/);
  await page.keyboard.press('Escape');
  await expect(ficha).toBeHidden();
  expect(errores).toEqual([]);
});

test('una escena de la bitácora se repite y se vuelve al vivo', async ({ page }) => {
  await listo(page, '/?m=1.9000');
  await expect(page.locator('#estado')).toHaveText('Repetición');
  await page.getByRole('button', { name: 'Ver la escena' }).first().click();
  await expect.poll(() => tick(page)).toBeLessThan(9000);
  await expect(page.locator('.globo').first()).toBeVisible({ timeout: 12_000 });
  await page.getByRole('button', { name: 'Volver al vivo' }).click();
  await expect(page.locator('#estado')).toContainText('En vivo');
});

test('cabe en un teléfono y las pestañas funcionan con teclado', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await listo(page, '/?m=1.9000');
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  await page.getByRole('tab', { name: 'Bitácora' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tabpanel', { name: 'Pleitos' })).toBeVisible();
});
