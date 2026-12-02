import { expect, test } from '@playwright/test';
import { allowAnimations, inEnglish, newParentEmail, signInByMagicLink } from '../support.ts';

// The second flow (spec #35): a Player enters Player Mode, runs a Session and sees the points.
test('a Player enters Player Mode, runs Fyrsta æfing and sees the points', async ({ page, context }) => {
  // The run's time is the page's clock, so the flow can jump through an Exercise's work.
  await page.clock.install();
  await inEnglish(page);
  await allowAnimations(context);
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

  // The Player Mode home, with the Session cards at Miðlungs, each naming its Difficulty.
  await expect(page.getByRole('link', { name: 'Switch Player' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '7 Sara' })).toBeVisible();
  await expect(page.getByRole('link', { name: /Fyrsta æfing/ })).toContainText('Beginner · 6 Exercises · 5:45');

  // A new Player has only Byrjandi open: the Miðstig and Framhald cards are taped over, not links,
  // and the scoreboard says how many Days until Miðstig opens.
  const scoreboard = page.getByRole('region', { name: 'Scoreboard' });
  await expect(scoreboard).toContainText('Next to open');
  await expect(scoreboard).toContainText('Intermediate');
  await expect(scoreboard).toContainText('3 more days');
  // The week starts at 0 of the goal of 3, with no weeks reached yet.
  await expect(scoreboard).toContainText('This week0/3');
  await expect(scoreboard).toContainText('Goal reached0weeks');
  for (const { name, difficulty } of [
    { name: 'Yamal-tækni', difficulty: 'Intermediate' },
    { name: 'Rekja og snúa', difficulty: 'Intermediate' },
    { name: 'Framhald', difficulty: 'Advanced' },
    { name: 'Töframenn', difficulty: 'Advanced' },
  ]) {
    await expect(page.getByRole('button', { name: `${name}, locked until ${difficulty} opens` })).toBeVisible();
    await expect(page.getByRole('link', { name: new RegExp(name) })).toHaveCount(0);
  }
  await page.getByRole('button', { name: 'Yamal-tækni, locked until Intermediate opens' }).click();
  await expect(page).toHaveURL(/\/player$/);
  // Its start screen, opened by URL, goes back to the home.
  await page.goto('/sessions/yamal-taekni');
  await expect(page).toHaveURL(/\/player$/);
  await expect(page.getByRole('button', { name: 'Yamal-tækni, locked until Intermediate opens' })).toBeVisible();

  // Player Mode survives a reload, and Parent screens are closed.
  await page.goto('/players/new');
  await expect(page).toHaveURL(/\/player$/);
  await expect(page.getByRole('link', { name: 'Switch Player' })).toBeVisible();

  // With no wifi, a Session never opened on this device can't start.
  await context.setOffline(true);
  await page.getByRole('link', { name: /Snertingar/ }).click();
  await expect(page.getByText('Needs a connection')).toBeVisible();
  await context.setOffline(false);
  await page.getByRole('link', { name: 'Back' }).click();

  await page.getByRole('link', { name: /Fyrsta æfing/ }).click();

  // The start screen: the Exercises in order, and the length at the picked Intensity.
  await expect(page.getByRole('heading', { name: 'Fyrsta æfing' })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Exercises' }).getByRole('listitem')).toHaveCount(6);
  await expect(page.getByText('Total 5:45')).toBeVisible();
  await page.getByRole('link', { name: /Hard/ }).click();
  await expect(page.getByText('Total 7:15')).toBeVisible();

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

  // Tipp-tapp and Rúlla in full at Erfitt (60 s each, 15 s rests), then half of Ýta og draga's 60 s:
  // stopping there leaves three of the six Exercises completed, so the run counts.
  await page.getByRole('button', { name: 'Continue' }).click();
  await page.clock.fastForward('03:01');
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Stop' }).click();

  // The scoring screen, still offline: the completed Exercises at once, and the points to come, with
  // no scoreboard until the result is in. The run waits in the outbox, so a reload keeps the screen.
  await expect(page.getByText('The run counted.')).toBeVisible();
  await expect(page.getByText('The points will show once the device is online.')).toBeVisible();
  await expect(page.getByRole('region', { name: 'Scoreboard' })).toBeHidden();
  await page.reload();
  await expect(page.getByText('The points will show once the device is online.')).toBeVisible();

  // Back online, the run is sent and the points show in place.
  await context.setOffline(false);
  const points = page.getByRole('region', { name: 'Points' });
  await expect(points.getByRole('list').first().getByRole('listitem')).toHaveText(['Agility+24', 'Ball control+72']);
  await expect(points.getByText('96 Skill Points')).toBeVisible();
  // The scoreboard above the sheet counts the run's Day: 1 of the goal of 3, not reached yet.
  const scored = page.getByRole('region', { name: 'Scoreboard' });
  await expect(scored).toContainText('This week1/3');
  await expect(scored).not.toContainText('Reached');
  await page.getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('link', { name: 'Switch Player' })).toBeVisible();

  // The Player Card counts the run: still Bronze, 96 of the 1,000 Skill Points to Silver.
  await page.getByRole('link', { name: 'Player Card' }).click();
  await expect(page.getByRole('heading', { name: 'Sara' })).toBeVisible();
  await expect(page.getByText('Bronze · 96 of 1,000 Skill Points to Silver')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Skill Ratings' }).getByRole('listitem')).toHaveText([
    '5Ball control 72 Skill Points',
    '0Dribbling 0 Skill Points',
    '0Feints 0 Skill Points',
    '1Agility 24 Skill Points',
    '0Kicking 0 Skill Points',
    '0Left foot 0 Skill Points',
  ]);
  await page.getByRole('link', { name: 'Back' }).click();

  // The next run starts on the Intensity of the last.
  await page.getByRole('link', { name: /Fyrsta æfing/ }).click();
  await expect(page.getByText('Total 7:15')).toBeVisible();
});
