import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type BrowserContext, expect, type Page } from '@playwright/test';

/** Where the API writes magic links instead of sending them (`RESEND_API_KEY=off`). */
export const outboxDir = fileURLToPath(new URL('./test-results/outbox', import.meta.url));

/** The production animations bucket, which the flows' content points at (playwright.config.ts). */
const animationsBucket = 'https://animations.thjalfurinn.saethor.is';

/**
 * Lets the flow's origin read the animations: the bucket's CORS policy allows only production's.
 * The real `.riv` passes through with this origin allowed, so Start waits for it as on a tablet.
 */
export async function allowAnimations(context: BrowserContext): Promise<void> {
  await context.route(`${animationsBucket}/**`, async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'access-control-allow-origin': '*' } });
  });
}

/** An email no earlier run has used: the database keeps its rows. */
export function newParentEmail(): string {
  return `parent-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

/** Shows the app in English, its source language, so the flows read the catalogue's keys. */
export async function inEnglish(page: Page): Promise<void> {
  await page.addInitScript(() => localStorage.setItem('thjalfurinn.language', 'en'));
}

/** Asks for a magic link on the sign-in screen and opens the one the API wrote to the outbox. */
export async function signInByMagicLink(page: Page, email: string): Promise<void> {
  await page.goto('/sign-in');
  await page.getByLabel('Email').fill(email);
  await page.getByRole('button', { name: 'Email me a sign-in link' }).click();
  await expect(page.getByRole('status')).toContainText(email);

  const link = await readFile(join(outboxDir, `${encodeURIComponent(email.toLowerCase())}.txt`), 'utf8');
  await page.goto(link);
}
