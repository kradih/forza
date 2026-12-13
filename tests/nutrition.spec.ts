import { test, expect, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
test.beforeEach(async ({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.addInitScript(() => localStorage.setItem('forza-language', 'es'));
});

test('El escáner busca un EAN sin conexión, calcula dos raciones y persiste tras recargar', async ({
  page,
  context,
  browserName,
}) => {
  // WPE WebKit on Linux crashes playing a canvas capture stream. Cover its keyboard fallback.
  const typed = browserName === 'webkit' && process.platform === 'linux';
  await page.addInitScript((typed) => {
    if (typed) {
      Object.defineProperty(navigator, 'mediaDevices', { value: undefined });
      return;
    }
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      value: async () => {
        // Encoded EAN-13 8480000209085, including its guard bars and check digit.
        const canvas = document.createElement('canvas');
        const sideways = Reflect.get(window, 'rotateCamera');
        canvas.width = sideways ? 240 : 480;
        canvas.height = sideways ? 480 : 240;
        const ctx = canvas.getContext('2d')!;
        if (sideways) ctx.setTransform(0, 1, -1, 0, 240, 0);
        const video = canvas.captureStream(10);
        const bits = 'a8c48d4e9c6ab672e9ca44ea'
          .split('')
          .map((d) => parseInt(d, 16).toString(2).padStart(4, '0'))
          .join('')
          .slice(0, 95);
        const track = video.getVideoTracks()[0];
        Reflect.set(window, 'testTrack', track);
        const timer = window.setInterval(() => {
          if (track.readyState === 'ended') window.clearInterval(timer);
          ctx.fillStyle = 'white';
          ctx.fillRect(0, 0, 480, 240);
          ctx.fillStyle = 'black';
          for (let i = 0; i < bits.length; i++) if (bits[i] === '1') ctx.fillRect(50 + 4 * i, 15, 4, 210);
        }, 80);
        return video;
      },
    });
  }, typed);
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const urls = (await (await fetch('/ngsw.json')).json()).assetGroups[0].urls;
          const cache = (await caches.keys()).find((n) => n.endsWith(':assets:forza:cache'));
          return (
            !!navigator.serviceWorker.controller &&
            !!cache &&
            (await (await caches.open(cache)).keys()).length === urls.length
          );
        }),
      { timeout: 15000 },
    )
    .toBe(true);
  await context.setOffline(true);
  await page.reload();
  await button(page, 'Nutrición').click();
  await button(page, 'Escanear').click();
  if (typed) {
    await page.getByLabel('Código de barras', { exact: true }).fill('8480000209085');
    await button(page, 'Buscar').click();
  }
  await expect(page.getByLabel('Cantidad', { exact: true })).toHaveValue('120');
  if (!typed) {
    await expect.poll(() => page.evaluate(() => Reflect.get(window, 'testTrack').readyState)).toBe('ended');
    await button(page, 'Cerrar').click();
    await page.evaluate(() => Reflect.set(window, 'rotateCamera', true));
    await button(page, 'Escanear').click();
    await expect(page.getByLabel('Cantidad', { exact: true })).toHaveValue('120');
    await expect.poll(() => page.evaluate(() => Reflect.get(window, 'testTrack').readyState)).toBe('ended');
  }
  await expect(page.locator('.preview')).toContainText('62 kcal');
  await button(page, '2 Raciones · 240 g').click();
  await button(page, 'Añadir al diario').click();
  await page.reload();
  await expect(page.locator('.nutrients')).toContainText('124 kcal');
  await expect(page.locator('.nutrients .protein')).toContainText('24 g');
});

test('Buscar, escalar, editar, estimar y borrar entradas sin perder los valores desconocidos', async ({
  page,
}) => {
  const click = (name: string) => button(page, name).click();
  await page.goto('/#nutricion');
  await click('Añadir alimento');
  await page.getByRole('searchbox').fill('8410128010119');
  await click('Buscar');
  await expect(page.getByLabel('Unidad')).toHaveValue('ml');
  await page.getByLabel('Cantidad', { exact: true }).fill('200');
  await click('Añadir al diario');
  await expect(page.locator('.nutrients .kcal')).toContainText('93 kcal');
  await click('Estimar');
  await page.getByLabel('Alimento o plato').fill('Tostada');
  await page.getByLabel('Raciones', { exact: true }).fill('1,5');
  await page.getByLabel('Calorías (kcal)').fill('100');
  await click('Añadir al diario');
  await expect(page.locator('.nutrients .kcal')).toContainText('243 kcal');
  await expect(page.locator('.nutrients .protein')).toContainText('6,6 g*');
  await expect(page.locator('.summary-card')).toContainText('Faltan datos');
  await click('Día anterior');
  await expect(page.locator('.food-entry')).toHaveCount(0);
  await click('Hoy');
  await page.locator('.food-entry').filter({ hasText: 'Tostada' }).click();
  await page.getByLabel('Raciones', { exact: true }).fill('2');
  await click('Guardar cambios');
  await expect(page.locator('.nutrients .kcal')).toContainText('293 kcal');
  await page.locator('.food-entry').filter({ hasText: 'Tostada' }).click();
  await click('Eliminar alimento');
  await click('Eliminar alimento');
  await expect(page.locator('.food-entry')).toHaveCount(1);
  await expect(page.locator('.summary-card')).not.toContainText('Faltan datos');
});

test('Código no catalogado, edición manual y reutilización al denegar la cámara', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'mediaDevices', { value: undefined }));
  const click = (name: string) => button(page, name).click();
  await page.goto('/#nutricion');
  await click('Escanear');
  await expect(page.getByRole('status')).toContainText('Cámara no disponible');
  await page.getByLabel('Código de barras', { exact: true }).fill('1234');
  await click('Buscar');
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByLabel('Código de barras', { exact: true }).fill('9999999999994');
  await click('Buscar');
  await expect(page.getByRole('status')).toContainText('no está en el catálogo');
  await page.getByLabel('Alimento o plato').fill('Pan local');
  await page.getByLabel('Calorías (kcal)').fill('260');
  await page.getByLabel('Cantidad', { exact: true }).fill('50');
  await click('Añadir al diario');
  await page.reload();
  await expect(page.locator('.nutrients .kcal')).toContainText('130 kcal');
  await click('Escanear');
  await page.getByLabel('Código de barras', { exact: true }).fill('9999999999994');
  await click('Buscar');
  await expect(page.getByLabel('Alimento o plato')).toHaveValue('Pan local');
  await click('Añadir al diario');
  await expect(page.locator('.nutrients .kcal')).toContainText('260 kcal');
});

test('Peso corporal por fecha, tendencia, estimación e historial', async ({ page }) => {
  const click = (name: string) => button(page, name).click();
  await page.goto('/#nutricion');
  await click('Día anterior');
  await click('Registrar peso');
  await page.getByLabel('Peso corporal (kg)').fill('0');
  await click('Guardar peso');
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByLabel('Peso corporal (kg)').fill('70,75');
  await page.getByLabel('Estimado').check();
  await click('Guardar peso');
  await click('Hoy');
  await click('Registrar peso');
  await page.getByLabel('Peso corporal (kg)').fill('71');
  await click('Guardar peso');
  await page.reload();
  await expect(page.locator('.chart-title')).toContainText('+0,25 kg');
  await click('Historial de peso');
  await page.getByRole('dialog').getByText('70,75 kg').click();
  await expect(page.getByLabel('Estimado')).toBeChecked();
  await page.getByLabel('Peso corporal (kg)').fill('71,5');
  await click('Guardar peso');
  await expect(page.locator('.chart-title')).toContainText('-0,5 kg');
  await click('Editar peso');
  await click('Eliminar peso');
  await click('Eliminar peso');
  await expect(page.locator('.chart-title')).toHaveCount(0);
  await expect(page.locator('.measurement')).toContainText('71,5 kg');
});
