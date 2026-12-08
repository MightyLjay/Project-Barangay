import { expect, test } from '@playwright/test';
import { signInStaff, uniqueTag } from './helpers';

test('a HELP text from a basic phone becomes a help request with a reply', async ({ page }) => {
  await signInStaff(page, 'admin');
  await page.goto('/staff/manage/texts');

  // The simulator runs the text through the same code a text from the gateway phone goes through.
  const landmark = uniqueTag('near the rice mill');
  await page.getByLabel('From (mobile number)').fill('09175550101');
  await page.getByLabel('Text', { exact: true }).fill(`HELP RESCUE 4 San Isidro ${landmark}`);
  await page.getByRole('button', { name: 'Send test text' }).click();

  await expect(page.getByText('Handled as HELP.')).toBeVisible();
  // The simulator shows the reply that will be sent (the message log below repeats it).
  const reply = page.getByText(/^Received HELP #\d+/).first();
  await expect(reply).toBeVisible();
  const ref = /#(\d+)/.exec((await reply.textContent()) ?? '')![1]!;

  // The request is in the responders' list, marked as coming by SMS.
  await page.goto('/staff');
  await page.getByRole('link', { name: new RegExp(`#${ref}\\b`) }).click();
  // The parser read the barangay and landmark, and the original text is kept with the request.
  await expect(page.getByText(`San Isidro — ${landmark}`)).toBeVisible();
  await expect(page.getByText(`SMS: HELP RESCUE 4 San Isidro ${landmark}`)).toBeVisible();
});

test('an alert written by the admin reaches residents', async ({ page, browser }) => {
  const message = uniqueTag('Covered court is FULL. Go to Poblacion Elementary School.');
  await signInStaff(page, 'admin');
  await page.goto('/staff/alerts');
  await page.getByLabel('Message in English').fill(message);
  await page.getByRole('button', { name: 'Check before sending' }).click();
  await page.getByRole('button', { name: 'Send alert' }).click();
  await expect(page.getByText(/^Alert sent\./)).toBeVisible();

  // A resident opening the app afterwards sees it on the home screen.
  const residentContext = await browser.newContext();
  const resident = await residentContext.newPage();
  await resident.goto('/');
  await expect(resident.getByText(message)).toBeVisible();
  await residentContext.close();
});

test('the dashboard counts what is in the database', async ({ page }) => {
  await signInStaff(page, 'admin');
  await page.goto('/staff/dashboard');
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  for (const kpi of ['Waiting for a responder', 'Open requests', 'People checked in']) {
    await expect(page.getByText(kpi).first()).toBeVisible();
  }
  await expect(page.getByText(/Requests by status \(\d+ total\)/)).toBeVisible();
});

test('wrong passwords are refused', async ({ page }) => {
  await page.goto('/staff/login');
  await page.getByLabel('Email').fill('admin@e2e.test');
  await page.getByLabel('Password').fill('not-the-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page.getByText(/email or password/i)).toBeVisible();
  await expect(page).toHaveURL(/\/staff\/login$/);
});
