import { describe, expect, it } from 'vitest';
import { privacyNoticeFor, readPrivacyNotice } from './privacy-notice.ts';

// Icelandic is authoritative; the English notice must never lag behind it.
describe('the privacy notice', () => {
  it('is updated in English on the same day as in Icelandic', () => {
    expect(privacyNoticeFor('en').lastUpdated).toBe(privacyNoticeFor('is').lastUpdated);
  });

  it('has the same sections in English as in Icelandic', () => {
    expect(sectionCount(privacyNoticeFor('en').body)).toBe(sectionCount(privacyNoticeFor('is').body));
  });

  it('refuses a notice that does not say when it was last updated', () => {
    expect(() => readPrivacyNotice('# Privacy\n\nSome text.')).toThrow();
  });
});

function sectionCount(markdown: string): number {
  return markdown.split('\n').filter((line) => line.startsWith('## ')).length;
}
