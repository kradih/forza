import { test, expect, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
test.beforeEach(async ({ page }) => {
  page.setDefaultTimeout(5000);
  await page.addInitScript(() => localStorage.setItem('forza-language', 'es'));
  page.on('pageerror', (e) => {
    throw e;
  });
});

test('sesión, RIR, edición, recarga, descanso, historial, récords y sugerencia', async ({ page }) => {
  const click = (name: string) => button(page, name).click();
  await page.goto('/');
  await click('Empezar entrenamiento');
  await click('Añadir ejercicio');
  await page.getByRole('dialog').getByText('Press de banca plano', { exact: true }).click();
  await expect(page.locator('.stopwatch')).toHaveCount(0);
  await click('Registrar serie');
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByLabel('Peso en kg').fill('12');
  await page.getByLabel('Repeticiones', { exact: true }).fill('10');
  await page.getByLabel('RIR', { exact: true }).selectOption({ label: '0' });
  await click('Registrar serie');
  await expect(page.locator('.summary')).toContainText('240 kg');
  await expect(page.getByRole('timer')).toContainText('Descanso');
  await expect(page.locator('button.set-row')).toContainText(/\d\d:\d\d/);
  await expect(page.locator('button.set-row span').last()).toHaveText('0');
  await click('+15 s');
  await page.reload();
  await expect(page.locator('.summary')).toContainText('240 kg');
  await expect(page.getByRole('timer')).toBeVisible();
  await click('Omitir');
  await expect(page.getByRole('timer')).toHaveCount(0);
  await expect(page.getByLabel('Peso en kg')).toHaveValue('12');
  await click('Registrar serie');
  await expect(page.locator('.summary')).toContainText('480 kg');
  await click('Editar serie 2');
  await page.getByRole('dialog').getByLabel('Peso en kg').fill('13,5');
  await click('Guardar cambios');
  await expect(page.locator('.summary')).toContainText('510 kg');
  await expect(page.getByLabel('Peso en kg')).toHaveValue('13,5');
  await click('Finalizar');
  await click('Finalizar y guardar');
  await click('Volver a inicio');
  await expect(page.locator('.week')).toContainText('510 kg');
  await click('Récords');
  await expect(page.locator('.best')).toContainText('510 kg');
  await expect(page.locator('.marks')).toContainText('13,5 kg');
  await expect(page.locator('.marks')).toContainText('18 kg');
  await expect(page.locator('.marks')).toContainText('510 kg');
  await expect(page.locator('.rep-row')).toHaveCount(2);
  await click('Historial');
  await page.locator('.history>button').click();
  await expect(page.locator('button.set-row')).toHaveCount(2);
  await click('Repetir');
  await expect(page.getByLabel('Peso en kg')).toHaveValue('13,5');
  await expect(page.getByLabel('Repeticiones', { exact: true })).toHaveValue('10');
  await expect(page.getByLabel('RIR', { exact: true }).locator('option:checked')).toHaveText('—');
  await expect(page.locator('button.set-row')).toHaveCount(0);
});

test('solo el móvil muestra los dos récords de la serie en la sesión, el historial y la ficha', async ({
  page,
  isMobile,
}) => {
  const click = (name: string) => button(page, name).click();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await click('Empezar entrenamiento');
  await click('Añadir ejercicio');
  await page.getByRole('dialog').getByText('Press de banca plano', { exact: true }).click();
  const records = page.locator('#move-press .exercise-records');
  await expect(records).toHaveCount(0);
  for (const [kg, reps] of [
    ['12,5', '15'],
    ['20', '8'],
  ]) {
    await page.getByLabel('Peso en kg').fill(kg);
    await page.getByLabel('Repeticiones', { exact: true }).fill(reps);
    await click('Registrar serie');
  }
  const pairs = ['15 rep. · 12,5 kg', '20 kg · 8 rep.'];
  if (isMobile) {
    await expect(records.locator('dt')).toHaveText(['Más repeticiones', 'Peso máximo']);
    await expect(records.locator('dd')).toHaveText(pairs);
  } else await expect(records).toHaveCount(0);
  await page.locator('#move-press .move-head img').click();
  const detail = page.getByRole('dialog').locator('.exercise-records');
  if (isMobile) await expect(detail.locator('dd')).toHaveText(pairs);
  else await expect(detail).toHaveCount(0);
  await click('Cerrar');
  await click('Finalizar');
  await click('Finalizar y guardar');
  await click('Volver a inicio');
  await page.getByRole('navigation').getByRole('button', { name: 'Historial' }).click();
  await page.locator('.history > button').click();
  await expect(page.locator('#move-press')).toBeVisible();
  if (isMobile) await expect(records.locator('dd')).toHaveText(pairs);
  else await expect(records).toHaveCount(0);
});

test('mantener + acelera el peso y las repeticiones sin añadir otro paso al soltar', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-03-20T12:00:00Z') });
  await page.goto('/');
  await button(page, 'Empezar entrenamiento').click();
  await button(page, 'Añadir ejercicio').click();
  await page.getByRole('dialog').getByText('Press de banca plano', { exact: true }).click();
  const kg = page.getByLabel('Peso en kg');
  const reps = page.getByLabel('Repeticiones', { exact: true });
  const weight = button(page, 'Subir peso');
  const count = button(page, 'Más repeticiones');
  await kg.fill('10');
  await reps.fill('8');
  await weight.click();
  await expect(kg).toHaveValue('10,5');
  await page.clock.pauseAt(new Date('2026-03-20T12:01:00Z'));
  await weight.hover();
  await page.mouse.down();
  await page.clock.runFor(390);
  await expect(kg).toHaveValue('10,5');
  await page.clock.runFor(110);
  await expect(kg).toHaveValue('11');
  await page.clock.runFor(1000);
  await expect(kg).toHaveValue('13,5');
  await page.clock.runFor(1000);
  await expect(kg).toHaveValue('18,5');
  await page.clock.runFor(1000);
  await expect(kg).toHaveValue('23,5');
  await page.mouse.up();
  await page.clock.runFor(500);
  await expect(kg).toHaveValue('23,5');
  await expect(reps).toHaveValue('8');
  const touch = { pointerType: 'touch', isPrimary: true, button: 0 };
  await count.dispatchEvent('pointerdown', touch);
  await page.clock.runFor(1000);
  await expect(reps).toHaveValue('11');
  await count.dispatchEvent('pointercancel', touch);
  await page.clock.runFor(1000);
  await expect(reps).toHaveValue('11');
  await count.press('Enter');
  await page.clock.runFor(100);
  await expect(reps).toHaveValue('12');
  await reps.fill('9998');
  await count.dispatchEvent('pointerdown', touch);
  await page.clock.runFor(1800);
  await count.dispatchEvent('pointerup', touch);
  await expect(reps).toHaveValue('9999');
});

test('catálogo, filtros y creación de una rutina', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Ejercicios').click();
  await expect(page.locator('.library button')).toHaveCount(60);
  await page.getByRole('searchbox').fill('pajaros');
  await expect(page.locator('.library button')).toHaveCount(1);
  await page.locator('.library button').click();
  await expect(page.locator('.detail')).toBeVisible();
  await button(page, 'Cerrar').click();
  await button(page, 'Entrenar').click();
  await button(page, 'Nueva rutina').click();
  await page.getByLabel('Nombre de la rutina').fill('Miércoles');
  await button(page, 'Añadir ejercicio').click();
  await page.getByRole('searchbox').fill('pistol');
  await page.locator('dialog .choices button').first().click();
  await button(page, 'Guardar rutina').click();
  await page.reload();
  await button(page, 'Iniciar Miércoles').click();
  await page.getByLabel('Repeticiones', { exact: true }).fill('8');
  await button(page, 'Registrar serie').click();
  await expect(page.locator('.summary')).toContainText('1 serie');
  await expect(page.locator('.summary')).toContainText('0 kg');
  await button(page, 'Editar serie 1').click();
  await button(page, 'Eliminar serie').click();
  await button(page, 'Eliminar serie').click();
  await expect(page.locator('button.set-row')).toHaveCount(0);
});

test('Core permite registrar, editar y consultar los segundos por lado', async ({ page, isMobile }) => {
  const click = (name: string) => button(page, name).click();
  await page.goto('/');
  await click('Ejercicios');
  await expect(button(page, 'Core')).toBeInViewport({ ratio: 1 });
  await click('Core');
  await expect(page.locator('.library button')).toHaveCount(14);
  await page.getByRole('searchbox').fill('side plank');
  await expect(page.locator('.library button')).toHaveCount(1);
  await page.locator('.library button').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog).toHaveAccessibleName('Plancha lateral');
  await expect(dialog).toContainText('segundos');
  await click('Empezar con este ejercicio');
  const seconds = page.getByLabel('Segundos por lado', { exact: true });
  await expect(page.getByLabel('RIR', { exact: true })).toHaveCount(0);
  await seconds.fill('0');
  await click('Registrar serie');
  await expect(page.getByRole('alert')).toContainText('segundos');
  await page.getByLabel('Peso en kg').fill('5');
  await seconds.fill('30');
  await click('Registrar serie');
  await expect(page.locator('.summary')).toContainText('0 kg');
  await expect(page.locator('.previous')).toContainText('30 s / lado');
  await click('Editar serie 1');
  await expect(dialog).toContainText('Duración');
  await dialog.getByLabel('Segundos por lado', { exact: true }).fill('45');
  await click('Guardar cambios');
  await page.reload();
  await expect(seconds).toHaveValue('45');
  if (isMobile) {
    await expect(page.locator('.exercise-records dd')).toHaveText([
      '45 s / lado · +5 kg',
      '+5 kg · 45 s / lado',
    ]);
  }
  await click('Añadir ejercicio');
  await expect(button(page, 'Core')).toBeInViewport({ ratio: 1 });
  await click('Core');
  await expect(dialog.locator('.choices button')).toHaveCount(14);
  await dialog.getByRole('searchbox').fill('crunch lateral');
  await expect(dialog.locator('.choices button')).toHaveCount(1);
  await dialog.locator('.choices button').click();
  await expect(page.locator('set-form')).toContainText('Rep. por lado');
  await page.getByLabel('Repeticiones', { exact: true }).fill('10');
  await click('Registrar serie');
  await click('Finalizar');
  await click('Finalizar y guardar');
  await click('Volver a inicio');
  await click('Récords');
  const plank = page.locator('.records article').filter({ hasText: 'Plancha lateral' });
  await expect(plank.locator('.rep-row')).toContainText('45 s / lado · 5 kg');
  await expect(plank).not.toContainText('1RM');
  await plank.locator('.rep-row').click();
  await expect(page.locator('#move-plancha-lateral .labels')).toContainText('s / lado');
  await expect(page.locator('#move-plancha-lateral button.set-row')).toContainText('45');
});

test('la caché funciona sin red, incluidas las fotos', async ({ page, context }) => {
  await page.goto('/');
  const files: string[] = await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    return (await (await fetch('/ngsw.json')).json()).assetGroups[0].urls;
  });
  await expect
    .poll(
      () =>
        page.evaluate(async () => {
          const names = await caches.keys();
          const cache = names.find((n) => n.endsWith(':assets:forza:cache'));
          if (!cache || !navigator.serviceWorker.controller) return [];
          return (await (await caches.open(cache)).keys()).map((r) => new URL(r.url).pathname).sort();
        }),
      { timeout: 10000 },
    )
    .toEqual(files.sort());
  await context.setOffline(true);
  await page.reload();
  await button(page, 'Ejercicios').click();
  await button(page, 'Core').click();
  const photos = page.locator('.library img');
  await expect(photos).toHaveCount(14);
  await photos.evaluateAll(async (images: HTMLImageElement[]) => {
    for (const img of images) {
      img.loading = 'eager';
      await img.decode();
      if (img.naturalWidth !== 508 || img.naturalHeight !== 508) throw new Error(img.src);
    }
  });
  await button(page, 'Entrenar').click();
  await button(page, 'Iniciar Pierna').click();
  await expect(page.locator('.move img').first()).toHaveJSProperty('complete', true);
  expect(
    await page
      .locator('.move img')
      .first()
      .evaluate((el: HTMLImageElement) => el.naturalWidth),
  ).toBeGreaterThan(400);
  await page.getByLabel('Peso en kg').fill('16');
  await page.getByLabel('Repeticiones', { exact: true }).fill('8');
  await button(page, 'Registrar serie').click();
  await page.reload();
  await expect(page.locator('.summary')).toContainText('128 kg');
});

test('sincroniza dos archivos mediante un directorio real del navegador', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'File System Access de escritorio');
  // Replace only the interactive chooser. All file operations use Chromium's OPFS.
  await page.addInitScript(() => {
    Object.defineProperty(window, 'showDirectoryPicker', {
      value: async () => {
        const root = await navigator.storage.getDirectory();
        return root.getDirectoryHandle('Pesas', { create: true });
      },
    });
  });
  await page.goto('/');
  await button(page, 'Sincronización').click();
  await button(page, 'Elegir carpeta').click();
  await expect(page.getByRole('dialog')).toContainText('Última sincronización');
  await button(page, 'Cerrar').click();
  await button(page, 'Iniciar Empuje').click();
  await page.getByLabel('Peso en kg').fill('12');
  await page.getByLabel('Repeticiones', { exact: true }).fill('10');
  await button(page, 'Registrar serie').click();
  await expect
    .poll(async () =>
      page.evaluate(async () => {
        const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pesas');
        for await (const handle of dir.values()) {
          if (handle.kind === 'file') {
            return JSON.parse(await (await handle.getFile()).text()).sessions[0]?.sets?.length || 0;
          }
        }
        return 0;
      }),
    )
    .toBe(1);
  await page.evaluate(async () => {
    const dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('Pesas');
    for await (const handle of dir.values()) {
      if (handle.kind !== 'file') continue;
      const snapshot = JSON.parse(await (await handle.getFile()).text());
      const session = snapshot.sessions[0];
      session.sets.push({ ...session.sets[0], id: crypto.randomUUID(), kg: 15 });
      const other = await dir.getFileHandle('forza-' + crypto.randomUUID() + '.json', { create: true });
      const file = await other.createWritable();
      await file.write(JSON.stringify(snapshot));
      await file.close();
      break;
    }
  });
  await page.reload();
  await expect(page.locator('.summary')).toContainText('540 kg');
  await button(page, 'Sincronización').click();
  await button(page, 'Desvincular carpeta').click();
  await expect(button(page, 'Elegir carpeta')).toBeVisible();
});

test('la vista se ajusta al ancho disponible', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.routine')).toHaveCount(3);
  await expect(page.locator('.hero')).toHaveCSS('background-image', /portada.webp/);
  for (const width of [320, 390, 721, 768, 820, 1024, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    const result = await page.evaluate(() => {
      const cards = Array.from(document.querySelectorAll('.routine'), (e) => e.getBoundingClientRect());
      return (
        document.documentElement.scrollWidth <= innerWidth &&
        cards.every((c, i) => !i || c.x >= cards[i - 1].right || c.y >= cards[i - 1].bottom)
      );
    });
    expect(result, 'ancho ' + width).toBe(true);
  }
});

test('importación manual, fusión idempotente y rechazo de JSON dañado', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Sincronización').click();
  const file = page.locator('dialog input[type="file"]');
  const upload = (body: string) =>
    file.setInputFiles({ name: 'forza-copia.json', mimeType: 'application/json', buffer: Buffer.from(body) });
  await upload('{"version":2}');
  await expect(page.getByRole('status')).toContainText('No se pudo importar');
  const backup = JSON.stringify({
    version: 1,
    routines: [],
    sessions: [
      {
        id: 'test',
        name: 'Viernes',
        start: 100,
        end: 500,
        deleted: false,
        updated: 500,
        exercises: ['press'],
        sets: [
          { id: 'one', updated: 250, deleted: false, exercise: 'press', at: 250, kg: 10, reps: 10, rir: 2 },
        ],
      },
    ],
  });
  await upload(backup);
  await expect(page.getByRole('status')).toContainText('Copia combinada');
  await upload(backup);
  await button(page, 'Cerrar').click();
  await button(page, 'Historial').click();
  await expect(page.locator('.history>button')).toHaveCount(1);
  await expect(page.locator('.history>button')).toContainText('200 kg');
});

test('la WebView de escritorio usa el puente nativo y omite el service worker', async ({ page }) => {
  await page.addInitScript(() => {
    const calls: string[] = [];
    Object.assign(window, {
      isTauri: true,
      nativeCalls: calls,
      __TAURI_INTERNALS__: {
        async invoke(command: string, args: Record<string, string>) {
          calls.push(command);
          switch (command) {
            case 'folder_status':
              return null;
            case 'choose_folder':
              return 'Forza local';
            case 'read_snapshots':
              return {};
            case 'write_snapshot':
              if (!/^forza-[a-f0-9-]{36}\.json$/.test(args.name)) throw Error('Archivo incorrecto');
              return;
            case 'export_backup':
              localStorage.setItem('test-backup', args.data);
              return;
            case 'forget_folder':
              return;
            default:
              throw Error(command);
          }
        },
      },
    });
  });
  await page.goto('/');
  await button(page, 'Sincronización').click();
  await button(page, 'Elegir carpeta').click();
  await expect(page.getByRole('dialog')).toContainText('Última sincronización');
  await button(page, 'Exportar').click();
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('test-backup')!).version)).toBe(1);
  await button(page, 'Desvincular carpeta').click();
  await expect(button(page, 'Elegir carpeta')).toBeVisible();
  expect(await page.evaluate(() => Reflect.get(window, 'nativeCalls'))).toEqual([
    'folder_status',
    'choose_folder',
    'read_snapshots',
    'write_snapshot',
    'export_backup',
    'forget_folder',
  ]);
  expect(await page.evaluate(async () => (await navigator.serviceWorker.getRegistrations()).length)).toBe(0);
});

test('El cronómetro de una plancha se pausa, se reanuda y guarda segundos completos', async ({ page }) => {
  const click = (name: string) => button(page, name).click();
  await page.clock.install({ time: new Date('2026-03-20T12:00:00Z') });
  await page.goto('/');
  await click('Empezar entrenamiento');
  await click('Añadir ejercicio');
  await page.getByRole('searchbox').fill('plancha lateral');
  await expect(page.locator('dialog .choices button')).toHaveCount(1);
  await page.locator('dialog .choices button').click();
  const timer = page.getByRole('timer', { name: 'Cronómetro' });
  const seconds = page.getByLabel('Segundos por lado', { exact: true });
  await expect(timer).toHaveText('0 s');
  await page.clock.pauseAt(new Date('2026-03-20T12:01:00Z'));
  const press = async (label: string, ms = 100) => {
    await click(label);
    await page.clock.runFor(ms);
  };
  await press('Empezar', 2750);
  await expect(timer).toHaveText('2 s');
  await expect(seconds).toBeDisabled();
  await press('Pausar', 3000);
  await expect(timer).toHaveText('2 s');
  await expect(seconds).toHaveValue('2');
  await press('Continuar', 1450);
  await expect(timer).toHaveText('4 s');
  await press('Reiniciar cronómetro', 2000);
  await expect(timer).toHaveText('0 s');
  await expect(seconds).toHaveValue('0');
  await press('Empezar', 5100);
  await page.reload();
  // IndexedDB opens asynchronously. Advance the paused rendering clock as it loads.
  await expect
    .poll(async () => {
      await page.clock.runFor(30);
      return timer.count();
    })
    .toBe(1);
  await page.clock.runFor(1100);
  await expect(timer).toHaveText('6 s');
  await press('Registrar serie');
  await expect(page.locator('.previous')).toContainText('6 s / lado');
  await expect(timer).toHaveText('0 s');
  await expect(page.locator('.rest')).toContainText('Descanso');
  await press('Empezar', 3100);
  await press('Pausar');
  await press('Registrar serie');
  await expect(page.locator('.previous')).toContainText('3 s / lado');
  await expect(page.locator('button.set-row')).toHaveCount(2);
  await press('Editar serie 2');
  await expect(page.getByRole('dialog').locator('.stopwatch')).toHaveCount(0);
});
