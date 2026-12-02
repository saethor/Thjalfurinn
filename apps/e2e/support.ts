import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, type Page } from '@playwright/test';

/** Where the API writes magic links instead of sending them (`RESEND_API_KEY=off`). */
export const outboxDir = fileURLToPath(new URL('./test-results/outbox', import.meta.url));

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
