import { i18n } from '@lingui/core';
import { messages as en } from '../locales/en.po';
import { messages as is } from '../locales/is.po';
import { type Language, languageFor } from './language.ts';

// The picked language lives on this device only: strictly necessary storage, no account field.
const storageKey = 'thjalfurinn.language';

/** Speaks the language picked on this device, or Icelandic, and tells assistive technology which. */
export function activateRememberedLanguage(): typeof i18n {
  activate(languageFor(readRemembered()));
  return i18n;
}

/** Switches the app to `language` now, and opens in it on this device from now on. */
export function pickLanguage(language: Language): void {
  try {
    localStorage.setItem(storageKey, language);
  } catch {
    // Storage can be off (private browsing); the choice then lasts until the tab closes.
  }
  activate(language);
}

function activate(language: Language): void {
  i18n.loadAndActivate({ locale: language, messages: { en, is }[language] });
  document.documentElement.lang = language;
}

function readRemembered(): string | null {
  try {
    return localStorage.getItem(storageKey);
  } catch {
    return null;
  }
}
