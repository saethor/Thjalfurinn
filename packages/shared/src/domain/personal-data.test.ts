import { describe, expect, it } from 'vitest';
import { scrubErrorReport, scrubPersonalData } from './personal-data.ts';

describe('scrubErrorReport', () => {
  it('scrubs what the app and the request attached, and keeps the names Sentry gives its SDK and the device', () => {
    const event = {
      sdk: { name: 'sentry.javascript.node' },
      contexts: { os: { name: 'iPadOS' } },
      request: { env: { REMOTE_ADDR: '10.0.0.1' }, data: { email: 'parent@example.is' } },
      extra: { player: { id: '0190-player', name: 'Sóley' } },
    };

    expect(scrubErrorReport(event)).toEqual({
      sdk: { name: 'sentry.javascript.node' },
      contexts: { os: { name: 'iPadOS' } },
      request: { env: { REMOTE_ADDR: '[removed]' }, data: { email: '[removed]' } },
      extra: { player: { id: '0190-player', name: '[removed]' } },
    });
  });
});

describe('scrubPersonalData', () => {
  it('removes names, PINs, emails and photos at any depth, keeping internal IDs', () => {
    const report = {
      playerId: '0190-player',
      input: { name: 'Sóley', number: 7, pin: '1234', guardian: { Email: 'parent@example.is', photo: 'data:…' } },
    };

    expect(scrubPersonalData(report)).toEqual({
      playerId: '0190-player',
      input: { name: '[removed]', number: 7, pin: '[removed]', guardian: { Email: '[removed]', photo: '[removed]' } },
    });
  });

  it('removes an email address written into a message', () => {
    expect(scrubPersonalData(['No account for parent@example.is yet.'])).toEqual(['No account for [email] yet.']);
  });
});
