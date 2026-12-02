import { expect, test } from '@playwright/test';
import { inEnglish, newParentEmail, signInByMagicLink } from '../support.ts';

// The second flow (spec #35): a Player enters Player Mode, runs a Session and sees the points.
// For now it stops an empty run; recording a run (#49) carries it on to the points.
test('a Player enters Player Mode with their PIN', async ({ page, context }) => {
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

  // With no wifi, a Session never opened on this device can't start.
  await context.setOffline(true);
  await page.getByRole('link', { name: /Yamal-tækni/ }).click();
  await expect(page.getByText('Needs a connection')).toBeVisible();
  await context.setOffline(false);
  await page.getByRole('link', { name: 'Back' }).click();

  await page.getByRole('link', { name: /Fyrsta æfing/ }).click();

  // The start screen: the Exercises in order, and the length at the picked Intensity.
  await expect(page.getByRole('heading', { name: 'Fyrsta æfing' })).toBeVisible();
  await expect(page.getByRole('listitem')).toHaveCount(7);
  await expect(page.getByText('Total 6:45')).toBeVisible();
  await page.getByRole('link', { name: /Hard/ }).click();
  await expect(page.getByText('Total 8:30')).toBeVisible();

  // The wifi drops: a Session opened before starts and runs from the device, even after a reload.
  await context.setOffline(true);
  await page.reload();

  // Start: the lead-in previews the first Exercise; skipping it goes to work.
  await page.getByRole('button', { name: 'Start' }).click();
  await expect(page.getByText('Get ready · first Tipp-tapp')).toBeVisible();
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(page.getByRole('heading', { name: 'Tipp-tapp' })).toBeVisible();
  await expect(page.getByText('Get ready')).toBeHidden();
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Continue' }).click();

  // The page reloads with no wifi: the run comes back from the device, paused.
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();

  // A closed tab's run comes back paused, and blocks Switch Player and another Session, still offline.
  await page.goto('/player');
  await expect(page.getByRole('link', { name: 'Continue the run' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Switch Player' })).toBeHidden();
  await page.getByRole('link', { name: /Fyrsta æfing/ }).click();
  await expect(page.getByRole('button', { name: 'Start' })).toBeHidden();
  await page.getByRole('link', { name: 'Continue the run' }).click();
  await expect(page.getByRole('heading', { name: 'Paused' })).toBeVisible();
  await context.setOffline(false);

  // Stopped before half an Exercise: nothing was completed, so the run isn't kept.
  await page.getByRole('button', { name: 'Stop' }).click();
  await expect(page.getByText("No Exercise was completed, so this run wasn't kept.")).toBeVisible();
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('link', { name: 'Switch Player' })).toBeVisible();
});
