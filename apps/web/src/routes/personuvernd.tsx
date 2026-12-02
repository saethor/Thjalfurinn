import { Trans, useLingui } from '@lingui/react/macro';
import { createFileRoute } from '@tanstack/react-router';
import { formatDay } from '@thjalfurinn/ui/lib/format';
import { marked } from 'marked';
import { useMemo } from 'react';
import { languageFor } from '../i18n/language.ts';
import { privacyNoticeFor } from '../privacy/privacy-notice.ts';

// The privacy notice (ADR 0017): public, in the language picked in the UI, and bundled with the app
// so it opens offline. `/privacy` redirects here.
export const Route = createFileRoute('/personuvernd')({
  component: PrivacyNotice,
});

function PrivacyNotice() {
  const { i18n } = useLingui();
  const language = languageFor(i18n.locale);
  const notice = useMemo(() => privacyNoticeFor(language), [language]);
  const html = useMemo(() => marked.parse(notice.body, { async: false }), [notice]);
  const lastUpdated = formatDay(notice.lastUpdated, language);

  return (
    <article className="flex flex-col gap-4 leading-relaxed [&_a]:underline [&_h1]:font-black [&_h1]:text-3xl [&_h2]:mt-4 [&_h2]:font-extrabold [&_h2]:text-xl [&_li]:ml-5 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1">
      {/* biome-ignore lint/security/noDangerouslySetInnerHtml: the Markdown is the repo's own notice, never anything a person typed. */}
      <div className="flex flex-col gap-4" dangerouslySetInnerHTML={{ __html: html }} />
      <p className="text-sm">
        <Trans>Last updated {lastUpdated}</Trans>
      </p>
    </article>
  );
}
