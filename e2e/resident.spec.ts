import { expect, test } from '@playwright/test';
import { registerResident, uniqueTag } from './helpers';

test.describe('resident', () => {
  test('home, centers and hotlines show the LGU data from the server', async ({ page }) => {
    await page.goto('/');
    // The demo organization's active emergency, read from the database through /bootstrap.
    await expect(page.getByText('Typhoon: Demo Typhoon')).toBeVisible();

    await page.goto('/centers');
    await expect(page.getByRole('heading', { name: 'Evacuation Centers' })).toBeVisible();
    for (const name of ['Poblacion Elementary School', 'San Isidro Covered Court']) {
      await expect(page.getByText(name).first()).toBeVisible();
    }

    await page.goto('/hotlines');
    await expect(page.getByRole('link', { name: /911/ }).first()).toBeVisible();
  });

  test('registers once, then marks the household safe', async ({ page }) => {
    const name = uniqueTag('Safe Resident');
    await registerResident(page, name, 'San Isidro');

    await page.goto('/safe');
    await expect(page.getByLabel(`You (${name})`)).toBeChecked();
    await page.getByLabel('At home or another safe place').check();
    await page.getByRole('button', { name: 'Send: we are safe' }).click();

    // "Sent" only appears after the server accepted it (otherwise it says it is saved on the phone).
    await expect(page.getByText('Sent to your barangay')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: 'Tell your family' })).toBeVisible();
  });

  test('switches the whole interface to Tagalog and remembers it', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Tagalog' }).click();
    await expect(page.getByRole('heading', { name: 'Ano ang kailangan mo?' })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Ano ang kailangan mo?' })).toBeVisible();
  });
});
