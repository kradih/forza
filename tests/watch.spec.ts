import { test, expect } from '@playwright/test';
import type { Session } from '../src/model';

test('Watch sets, live readings and final report share one journal entry without exporting Health readings', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem('forza-language', 'es');
    const listeners = new Map<string, (event: unknown) => void>();
    const sent: { json: string; start: boolean }[] = [];
    let snapshot = { inbox: {}, reports: {} };
    let watchStatus = 'ready';
    const promises = (names: string[]) => names.map((name) => ({ name, rtype: 'promise' }));
    Object.assign(window, {
      CapacitorCustomPlatform: { name: 'ios' },
      Capacitor: {
        PluginHeaders: [
          { name: 'WorkoutFolder', methods: promises(['status', 'exportBackup']) },
          {
            name: 'ForzaHealth',
            methods: [...promises(['submit', 'snapshot', 'acknowledge']), { name: 'addListener' }],
          },
        ],
        nativeCallback(
          _: string,
          __: string,
          options: { eventName: string },
          callback: (event: unknown) => void,
        ) {
          listeners.set(options.eventName, callback);
          return options.eventName;
        },
        async nativePromise(
          _: string,
          method: string,
          options: { json: string; start: boolean; data: string; token: string },
        ) {
          if (method === 'status') return {};
          if (method === 'snapshot') return { json: JSON.stringify(snapshot), storageError: false, watchStatus };
          if (method === 'submit') {
            sent.push(options);
            if (options.start) {
              watchStatus = 'connecting';
              listeners.get('changed')!({});
            }
          }
          if (method === 'acknowledge') {
            snapshot.inbox = {};
            localStorage.setItem('receipt', options.token);
          }
          if (method === 'exportBackup') localStorage.setItem('export', options.data);
        },
      },
      unreachable() {
        watchStatus = 'offline';
        listeners.get('changed')!({});
      },
      watchEvent(done: boolean) {
        const session: Session = JSON.parse(sent[0].json);
        const at = Date.now();
        const workout = {
          ...session,
          exercises: ['press'],
          end: done ? at : undefined,
          updated: at,
          sets: [{ id: 'watch-set', at, updated: at, deleted: false, exercise: 'press', kg: 12.5, reps: 10 }],
        };
        snapshot = {
          reports: {
            [session.id]: {
              state: done ? 'saved' : 'watch',
              readings: { kcal: 111, average: 129, peak: 157 },
            },
          },
          inbox: { [session.id]: { token: done ? 'done' : 'live', workout } },
        };
        listeners.get('changed')!({});
      },
      pulse() {
        listeners.get('readings')!({
          id: JSON.parse(sent[0].json).id,
          json: JSON.stringify({ bpm: 137, pulseAt: Date.now(), kcal: 108 }),
        });
      },
      sent,
    });
  });
  const button = (name: string) => page.getByRole('button', { name, exact: true });
  await page.goto('/');
  await button('Empezar entrenamiento').click();
  await expect.poll(() => page.evaluate(() => Reflect.get(window, 'sent')[0]?.start)).toBe(true);
  await expect(page.getByRole('status')).toContainText('Conectando con el Apple Watch');
  await expect(button('Conectar Apple Watch')).toHaveCount(0);
  await page.evaluate(() => Reflect.get(window, 'unreachable')());
  await expect(page.getByRole('status')).toContainText('Tu sesión sigue en el iPhone');
  await button('Conectar Apple Watch').click();
  await expect(page.getByRole('status')).toContainText('Conectando con el Apple Watch');
  const starts = await page.evaluate(() => Reflect.get(window, 'sent'));
  expect(starts).toHaveLength(2);
  expect(starts[1]).toEqual(starts[0]);
  await page.evaluate(() => Reflect.get(window, 'watchEvent')(false));
  await expect(page.locator('.summary')).toContainText('250 kg');
  await expect(page.locator('.watch-link')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('receipt'))).toBe('live');
  await page.evaluate(() => Reflect.get(window, 'pulse')());
  await expect(page.locator('.vitals')).toContainText('137 ppm');
  await expect(page.locator('.vitals')).toContainText('108 kcal');
  await button('Registrar serie').click();
  await expect(page.locator('.summary')).toContainText('500 kg');
  await expect
    .poll(() => page.evaluate(() => JSON.parse(Reflect.get(window, 'sent').at(-1).json).sets.length))
    .toBe(2);
  await page.evaluate(() => Reflect.get(window, 'watchEvent')(true));
  await expect(page.locator('.vitals')).toContainText('Guardado en Salud');
  await expect(page.locator('.vitals')).toContainText('129 ppm');
  await expect(page.locator('.vitals')).toContainText('157 ppm');
  await expect(page.locator('.summary')).toContainText('500 kg');
  await expect(page.getByRole('timer')).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => localStorage.getItem('receipt'))).toBe('done');
  await button('Historial').first().click();
  await expect(page.locator('.history > button')).toHaveCount(1);
  await expect(page.locator('.history')).toContainText('111 kcal');
  await button('Progreso').click();
  await expect(page.locator('.averagePulse strong')).toHaveText('129 ppm');
  await expect(page.locator('.activeEnergy strong')).toHaveText('111 kcal');
  await button('Sincronización').click();
  await button('Exportar').click();
  const data = await page.evaluate(() => localStorage.getItem('export')!);
  expect(JSON.parse(data).sessions[0].sets).toHaveLength(2);
  expect(data).not.toMatch(/"(?:kcal|bpm|readings|average|peak)"/);
  expect(await page.evaluate(() => Reflect.get(window, 'sent').length)).toBe(3);
  await page.reload();
  await button('Historial').click();
  await expect(page.locator('.history > button')).toHaveCount(1);
  await expect(page.locator('.history')).toContainText('500 kg');
});
