import { test, expect, type Page } from '@playwright/test';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

test.use({ locale: 'es-ES' });

test('English is the default even on a Spanish device. Both choices survive a reload.', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveTitle('Forza · Workout journal');
  await expect(button(page, 'Start workout')).toBeVisible();
  await expect(button(page, 'Start Legs')).toBeVisible();
  await button(page, 'Settings').click();
  await expect(page.getByLabel('Language')).toHaveValue('en');
  await page.getByLabel('Rest between sets').selectOption({ label: '02:00' });
  await page.getByLabel('Language').selectOption('es');
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Ajustes');
  await expect(page.locator('html')).toHaveAttribute('lang', 'es');
  await expect(page).toHaveTitle('Forza · Diario de entrenamiento');
  await button(page, 'Cerrar').click();
  await page.reload();
  await expect(button(page, 'Iniciar Pierna')).toBeVisible();
  await button(page, 'Ajustes').click();
  await expect(page.getByLabel('Idioma')).toHaveValue('es');
  await page.getByLabel('Idioma').selectOption('en');
  await expect(page.getByLabel('Rest between sets').locator('option:checked')).toHaveText('02:00');
  await page.reload();
  await expect(button(page, 'Start workout')).toBeVisible();
});

test('Switch language during a workout and preserve logged sets, numbers and custom titles', async ({
  page,
}) => {
  await page.goto('/');
  await button(page, 'Start Push').click();
  await expect(page.locator('.session-title h1')).toHaveText('Push');
  await button(page, 'Log set').click();
  await expect(page.getByRole('alert')).toContainText('Enter a weight');
  await page.getByLabel('Weight in kg').fill('12.5');
  await page.getByLabel('Repetitions', { exact: true }).fill('10');
  await button(page, 'Log set').click();
  await expect(page.locator('.summary')).toContainText('1 set');
  await expect(page.locator('.summary')).toContainText('250 kg');
  await expect(page.locator('.previous')).toContainText('12.5 kg');
  await button(page, 'Settings').click();
  await page.getByLabel('Language').selectOption('es');
  await button(page, 'Cerrar').click();
  await expect(page.locator('.session-title h1')).toHaveText('Empuje');
  await expect(page.getByLabel('Peso en kg')).toHaveValue('12,5');
  await expect(page.locator('.previous')).toContainText('12,5 kg');
  await expect(page.locator('.summary')).toContainText('1 serie');
  await expect(page.locator('.summary')).toContainText('250 kg');
  await button(page, 'Editar serie 1').click();
  await expect(page.getByRole('dialog')).toContainText('Peso · 1RM · Repeticiones · Volumen');
  await button(page, 'Cerrar').click();
  await button(page, 'Empuje').click();
  await page.getByRole('textbox', { name: 'Nombre del entrenamiento' }).fill('Miércoles');
  await button(page, 'Guardar').click();
  await button(page, 'Ajustes').click();
  await page.getByLabel('Idioma').selectOption('en');
  await button(page, 'Close').click();
  await button(page, 'Finish').click();
  await button(page, 'Finish and save').click();
  await button(page, 'Back to home').click();
  await page.reload();
  await button(page, 'Records').click();
  await expect(page.locator('.best')).toContainText('Miércoles');
  await expect(page.locator('.best')).toContainText('250 kg');
  await expect(page.locator('.record-head')).toContainText('Flat dumbbell bench press');
  await button(page, 'History').click();
  await expect(page.locator('.history')).toContainText('Miércoles');
});

test('Exercise search keeps the current filter and matches both languages', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Exercises').click();
  await expect(page.locator('.library button')).toHaveCount(60);
  await button(page, 'Shoulders').click();
  await page.getByRole('searchbox').fill('pajaros');
  await expect(page.locator('.library button')).toHaveCount(1);
  await page.locator('.library button').click();
  await expect(page.getByRole('dialog')).toHaveAccessibleName('Reverse fly');
  await expect(page.getByRole('dialog')).toContainText('Lean forward');
  await button(page, 'Close').click();
  await button(page, 'Settings').click();
  await page.getByLabel('Language').selectOption('es');
  await button(page, 'Cerrar').click();
  await expect(page.locator('.chips .selected')).toHaveText('Hombros');
  await page.getByRole('searchbox').fill('reverse fly');
  await expect(page.locator('.library button')).toHaveCount(1);
  await expect(page.locator('.library button')).toContainText('Aperturas inversas');
});

test('Custom rest persists and applies from the next set without resetting a running timer', async ({
  page,
}) => {
  await page.goto('/');
  await button(page, 'Settings').click();
  const rest = page.getByLabel('Rest between sets');
  await expect(rest.locator('option:checked')).toHaveText('01:30');
  await rest.selectOption({ label: 'Custom' });
  await page.getByLabel('Minutes').fill('2');
  await page.getByLabel('Seconds').fill('65');
  await expect(button(page, 'Save time')).toBeDisabled();
  await page.getByLabel('Seconds').fill('15');
  await button(page, 'Save time').click();
  await expect(page.getByRole('dialog')).toContainText('02:15');
  await page.reload();
  await button(page, 'Settings').click();
  await expect(page.getByLabel('Minutes')).toHaveValue('2');
  await expect(page.getByLabel('Seconds')).toHaveValue('15');
  await button(page, 'Close').click();
  await button(page, 'Start Push').click();
  await page.getByLabel('Weight in kg').fill('10');
  await page.getByLabel('Repetitions', { exact: true }).fill('8');
  await button(page, 'Log set').click();
  await expect(page.getByRole('timer')).toContainText(/02:1[0-5]/);
  await button(page, 'Settings').click();
  await rest.selectOption({ label: 'Off' });
  await button(page, 'Close').click();
  await expect(page.getByRole('timer')).toContainText('02:');
  await button(page, 'Log set').click();
  await expect(page.getByRole('timer')).toHaveCount(0);
});
