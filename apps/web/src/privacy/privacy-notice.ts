import type { Language } from '../i18n/language.ts';
import en from './privacy-notice.en.md?raw';
import is from './privacy-notice.is.md?raw';

/** The privacy notice in one language: its Markdown body and the Day it last changed (YYYY-MM-DD). */
export type PrivacyNotice = { lastUpdated: string; body: string };

// Bundled into the route's code rather than fetched, so the notice opens offline once the app is
// cached (ADR 0017).
const notices: Record<Language, string> = { is, en };

/** The notice in `language`. Icelandic is authoritative; English must say the same. */
export function privacyNoticeFor(language: Language): PrivacyNotice {
  return readPrivacyNotice(notices[language]);
}

/**
 * Splits a notice file into its "last updated" Day and its body. The file opens with a front-matter
 * line `lastUpdated: YYYY-MM-DD` between `---` fences; a file without one is a mistake in the repo.
 */
export function readPrivacyNotice(file: string): PrivacyNotice {
  const match = /^---\nlastUpdated: (\d{4}-\d{2}-\d{2})\n---\n/.exec(file);
  if (match?.[1] === undefined) throw new Error('A privacy notice must open with its lastUpdated date.');
  return { lastUpdated: match[1], body: file.slice(match[0].length) };
}
