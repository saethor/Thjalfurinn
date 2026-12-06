import { useLingui } from '@lingui/react/macro';
import { pickLanguage } from './i18n.ts';
import { type Language, languages } from './language.ts';

// Each language is named in itself, so a person who can't read the current one still finds theirs.
const ownNames: Record<Language, string> = { is: 'Íslenska', en: 'English' };

/** Picks the app's language; the choice is remembered on this device. */
export function LanguagePicker() {
  const { i18n, t } = useLingui();

  return (
    // Named so it slides to its place when a screen's header is a little taller or shorter.
    <label className="flex items-center gap-2 text-sm motion-safe:[view-transition-name:language]">
      <span className="sr-only">{t`Language`}</span>
      <select
        value={i18n.locale}
        onChange={(event) => pickLanguage(languageOf(event.target.value))}
        className="rounded-md border border-current bg-transparent px-2 py-1"
      >
        {languages.map((language) => (
          <option key={language} value={language} lang={language}>
            {ownNames[language]}
          </option>
        ))}
      </select>
    </label>
  );
}

function languageOf(value: string): Language {
  return languages.find((language) => language === value) ?? 'is';
}
