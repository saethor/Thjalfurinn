export type Language = 'is' | 'en';

/** The languages the picker offers, Icelandic first. */
export const languages: readonly Language[] = ['is', 'en'];

/**
 * The language to open in: the one picked on this device, or Icelandic. The browser's own
 * languages are ignored, so a family tablet set to English still opens in Icelandic.
 */
export function languageFor(remembered: string | null): Language {
  return languages.find((language) => language === remembered) ?? 'is';
}
