import { test, expect, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const select = (page: Page, name: string, label: string) =>
  page.getByRole('combobox', { name, exact: true }).selectOption({ label });

test('Log pain outside a workout, edit, filter by area and delete it in Spanish', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Log pain').click();
  await expect(page.getByRole('dialog')).toContainText('Outside a workout');
  await expect(button(page, 'Save pain entry')).toBeDisabled();
  await select(page, 'Body area', 'Knee');
  await select(page, 'Side', 'Left');
  await button(page, '0').click();
  await button(page, 'Save pain entry').click();
  await page.reload();
  await button(page, 'Stats').click();
  await expect(page.locator('.averagePain strong')).toHaveText('0/10');
  await expect(page.locator('.averageEffort strong')).toHaveText('—');
  await expect(page.locator('.pain-entry')).toContainText('Knee · Left');
  await select(page, 'Body area', 'Ankle');
  await expect(page.locator('.pain-entry')).toHaveCount(0);
  await expect(page.locator('.averagePain strong')).toHaveText('—');
  await select(page, 'Body area', 'All areas');
  await button(page, 'Settings').click();
  await select(page, 'Language', 'Español');
  await button(page, 'Cerrar').click();
  await page.locator('.pain-entry').click();
  await button(page, '4').click();
  await page.getByLabel('Posible lesión').check();
  await page.getByLabel('Notas').fill('Al subir escaleras');
  await button(page, 'Guardar registro de dolor').click();
  await expect(page.locator('.averagePain strong')).toHaveText('4/10');
  await expect(page.locator('.pain-entry')).toContainText('Rodilla · Izquierdo');
  await expect(page.locator('.pain-entry')).toContainText('Posible lesión');
  await page.locator('.pain-entry').click();
  await button(page, 'Eliminar registro').click();
  await button(page, 'Eliminar registro').click();
  await page.reload();
  await expect(page.locator('.pain-entry')).toHaveCount(0);
  await expect(page.locator('.averagePain strong')).toHaveText('—');
});

test('Log pain during a workout and at finish without losing the effort rating or notes', async ({
  page,
}) => {
  await page.goto('/');
  await button(page, 'Start Push').click();
  await page.getByLabel('Weight in kg').fill('10');
  await page.getByLabel('Repetitions', { exact: true }).fill('12');
  await button(page, 'Log pain').click();
  await expect(page.getByRole('dialog')).toContainText('Linked to your current workout');
  await select(page, 'Body area', 'Shoulder');
  await button(page, '3').click();
  await button(page, 'Save pain entry').click();
  await button(page, 'Log set').click();
  await button(page, 'Finish').click();
  const panel = page.getByRole('dialog');
  await panel.getByRole('button', { name: '8', exact: true }).click();
  await panel.getByLabel('Notes').fill('Tired after the last set');
  await button(page, 'Add pain entry').click();
  await select(page, 'Body area', 'Wrist');
  await panel.getByRole('button', { name: '6', exact: true }).click();
  await page.getByLabel('Possible injury').check();
  await button(page, 'Save pain entry').click();
  await expect(panel.locator('.pain-entry')).toHaveCount(2);
  await expect(panel.getByLabel('Notes')).toHaveValue('Tired after the last set');
  await expect(panel.getByRole('button', { name: '8', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Finish and save').click();
  await button(page, 'View workout').click();
  await page.reload();
  await expect(page.locator('.feedback')).toContainText('8/10');
  await expect(page.locator('.feedback')).toContainText('Tired after the last set');
  await expect(page.locator('.pain-entry')).toHaveCount(2);
  await page.locator('.feedback').click();
  await panel.getByRole('button', { name: '7', exact: true }).click();
  await button(page, 'Save changes').click();
  await button(page, 'Stats').click();
  await expect(page.locator('.averageEffort strong')).toHaveText('7/10');
  await expect(page.locator('.averagePain strong')).toHaveText('4.5/10');
  await expect(page.locator('.volume strong')).toHaveText('240 kg');
  await expect(page.locator('.sessions strong')).toHaveText('1');
  await select(page, 'Period', '7 days');
  await expect(page.locator('.volume .bars button')).toHaveCount(7);
  await page.locator('.averageEffort .bars button').last().click();
  await expect(page.locator('.volume small')).toContainText('240 kg');
  await button(page, 'Previous period').click();
  await expect(page.locator('.sessions strong')).toHaveText('0');
  await button(page, 'Next period').click();
  await expect(page.locator('.sessions strong')).toHaveText('1');
  await select(page, 'Period', '6 months');
  await expect(page.locator('.volume .bars button')).toHaveCount(6);
  await expect(page.locator('.averagePain strong')).toHaveText('4.5/10');
});

test('Exercise progress links sets to each period and adapts to timed holds', async ({ page }) => {
  await page.addInitScript(() => {
    const sessions = [0, 2].map((days) => {
      const start = new Date();
      start.setDate(start.getDate() - days);
      const at = start.getTime();
      const sets = [
        { exercise: 'press', kg: 12 - days, reps: 10 },
        { exercise: 'plancha-lateral', kg: 0, reps: 40 - days * 5 },
        { exercise: 'ruso', kg: 12, reps: 10 },
      ].map((set) => ({ ...set, id: set.exercise + days, at, updated: at, rir: null, deleted: false }));
      return {
        id: 'test-' + days,
        name: 'Test',
        exercises: sets.map((s) => s.exercise),
        sets,
        start: at,
        end: at,
        updated: at,
        deleted: false,
      };
    });
    localStorage.setItem('forza-pending-example', JSON.stringify({ version: 1, routines: [], sessions }));
  });
  await page.goto('/#stats');
  await expect(page.locator('.volume strong')).toHaveText('680 kg');
  await select(page, 'Period', '7 days');
  await select(page, 'Exercise', 'Flat dumbbell bench press');
  await expect(page.locator('.averagePain, .averageEffort, .pain-tools')).toHaveCount(0);
  await expect(page.locator('.sessions strong')).toHaveText('2');
  await expect(page.locator('.maxWeight strong')).toHaveText('12 kg');
  await expect(page.locator('.estimated strong')).toHaveText('16 kg');
  await expect(page.locator('.volume strong')).toHaveText('440 kg');
  await expect(page.locator('.totalCount strong')).toHaveText('20');
  await expect(page.locator('.exercise-history a')).toHaveCount(2);
  await page.locator('.maxWeight .bars button').last().click();
  await expect(page.locator('.volume small')).toContainText('240 kg');
  await expect(page.locator('.exercise-history a')).toHaveCount(1);
  await expect(page.locator('.set-values span')).toHaveText('12 kg × 10 reps');
  await select(page, 'Exercise', 'Side plank');
  await expect(page.locator('.exercise-history a')).toHaveCount(2);
  await expect(page.locator('.volume, .estimated')).toHaveCount(0);
  await expect(page.locator('.bestCount strong')).toHaveText('40 s');
  await expect(page.locator('.totalCount strong')).toHaveText('70 s');
  await expect(page.locator('.bestCount small')).toHaveText('Seconds per side');
  await button(page, 'Previous period').click();
  await expect(page.locator('workout-statistics .empty')).toContainText('No sets');
  await button(page, 'Next period').click();
  await select(page, 'Exercise', 'All exercises');
  await expect(page.locator('.volume strong')).toHaveText('680 kg');
  await button(page, 'Records').click();
  await page.locator('.record-head').filter({ hasText: 'Russian twist' }).click();
  await button(page, 'View progress').click();
  await expect(page.locator('.volume strong')).toHaveText('240 kg');
  await button(page, 'Settings').click();
  await select(page, 'Language', 'Español');
  await button(page, 'Cerrar').click();
  await expect(page.getByLabel('Ejercicio', { exact: true }).locator('option:checked')).toHaveText(
    'Giros rusos',
  );
  await page.locator('.exercise-history a').first().click();
  await expect(page.locator('.summary')).toContainText('360 kg');
});
