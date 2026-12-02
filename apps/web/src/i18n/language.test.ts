import { describe, expect, it } from 'vitest';
import { languageFor } from './language.ts';

describe('languageFor', () => {
  it('opens in Icelandic on a device where no language was picked', () => {
    expect(languageFor(null)).toBe('is');
  });

  it('remembers English when it was picked on this device', () => {
    expect(languageFor('en')).toBe('en');
  });

  it('opens in Icelandic when the remembered choice is one the app does not speak', () => {
    expect(languageFor('de')).toBe('is');
  });
});
