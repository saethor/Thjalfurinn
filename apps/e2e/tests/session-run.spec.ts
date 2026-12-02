import { expect, test } from '@playwright/test';
import { inEnglish, newParentEmail, signInByMagicLink } from '../support.ts';

// The second flow (spec #35): a Player enters Player Mode, runs a Session and sees the points.
// For now it ends on the Player Mode home; the Session Run tickets carry it on from there.
test('a Player enters Player Mode with their PIN', async ({ page }) => {
  await inEnglish(page);
  await signInByMagicLink(page, newParentEmail());
  await page.getByRole('button', { name: 'Not now' }).click();
  await page.getByRole('link', { name: 'Create Player' }).click();
  await page.getByRole('textbox', { name: 'Name' }).fill('Sara');
  await page.getByRole('spinbutton', { name: 'Shirt number' }).fill('7');
  await page.getByRole('textbox', { name: 'PIN (4 digits)' }).fill('1234');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Create Player' }).click();

  await page.getByRole('link', { name: 'Enter Player Mode' }).click();
  await page.getByRole('link', { name: /Sara/ }).click();
  for (const digit of ['1', '2', '3', '9']) await page.getByRole('button', { name: digit, exact: true }).click();
  await expect(page.getByRole('alert')).toHaveText('Wrong PIN. 4 tries left.');
  for (const digit of ['1', '2', '3', '4']) await page.getByRole('button', { name: digit, exact: true }).click();

  // The Player Mode home, with the Session cards at Miðlungs.
  await expect(page.getByRole('link', { name: 'Switch Player' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '7 Sara' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Fyrsta æfing/ })).toContainText('7 Exercises · 6:45');

  // Player Mode survives a reload, and Parent screens are closed.
  await page.goto('/players/new');
  await expect(page).toHaveURL(/\/player$/);
  await expect(page.getByRole('link', { name: 'Switch Player' })).toBeVisible();

  await page.getByRole('link', { name: /Fyrsta æfing/ }).click();

  // The start screen: the Exercises in order, and the length at the picked Intensity.
  await expect(page.getByRole('heading', { name: 'Fyrsta æfing' })).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveCount(7);
  await expect(page.getByText('Total 6:45')).toBeVisible();
  await page.getByRole('link', { name: /Hard/ }).click();
  await expect(page.getByText('Total 8:30')).toBeVisible();
});
