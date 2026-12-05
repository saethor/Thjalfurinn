import { expect, test } from '@playwright/test';
import { inEnglish, newParentEmail, signInByMagicLink } from '../support.ts';

test('a Parent signs in by magic link and creates a Player', async ({ page }) => {
  await inEnglish(page);
  await signInByMagicLink(page, newParentEmail());
  // A first sign-in offers a passkey once.
  await page.getByRole('button', { name: 'Not now' }).click();
  await expect(page.getByRole('heading', { name: 'Your Players' })).toBeVisible();

  await page.getByRole('link', { name: 'Create Player' }).click();
  await page.getByRole('textbox', { name: 'Name' }).fill('Sara');
  await page.getByRole('spinbutton', { name: 'Shirt number' }).fill('7');
  await page.getByRole('textbox', { name: 'PIN (4 digits)' }).fill('1234');
  await page.getByRole('checkbox').check();
  await page.getByRole('button', { name: 'Create Player' }).click();

  await expect(page.getByRole('heading', { name: 'Your Players' })).toBeVisible();
  // One column per Player: her shirt number and name, and her scoreboard as she sees it.
  const sara = page.getByRole('region', { name: '7 Sara' });
  await expect(sara.getByRole('region', { name: 'Scoreboard' })).toContainText('0/3');
  await expect(sara.getByRole('link', { name: 'Name, number and PIN' })).toBeVisible();
});
