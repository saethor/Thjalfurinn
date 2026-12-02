import type { Email, MagicLinkEmail } from '../adapters.ts';

/**
 * The real `email` adapter: Resend's HTTP API. The sending domain (`mail.thjalfurinn.saethor.is`)
 * is set up in Resend's EU region (ADR 0014). An email carries sign-in content only, never
 * anything about a Player.
 */
export function createResendEmail({ apiKey, from }: { apiKey: string; from: string }): Email {
  return {
    async sendMagicLink(email) {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
        body: JSON.stringify({ from, to: [email.to], ...magicLinkMessage(email) }),
      });
      // The status only: the body may repeat the address, which an error report must not carry.
      if (!response.ok) throw new Error(`Resend refused the magic link email: ${response.status}.`);
    },
  };
}

// Icelandic first, the UI's default language, then English: the email is sent before anyone has
// picked a language on this device.
function magicLinkMessage({ link }: MagicLinkEmail) {
  return {
    subject: 'Þjálfurinn: innskráning / sign in',
    text: [
      'Opnaðu þennan hlekk til að skrá þig inn í Þjálfurinn:',
      link,
      'Hlekkurinn gildir í 15 mínútur og aðeins einu sinni. Ef þú baðst ekki um hann geturðu hunsað þennan póst.',
      '',
      'Open this link to sign in to Þjálfurinn:',
      link,
      "The link works once, for 15 minutes. If you didn't ask for it, you can ignore this email.",
    ].join('\n'),
  };
}
