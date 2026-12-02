/**
 * Exercise and Session content is data, Icelandic always and English once the Admin page adds it:
 * the text in the app's language, or the Icelandic.
 */
export function localized<T>(text: { is: T; en?: T | undefined }, locale: string): T {
  return (locale === 'en' ? text.en : undefined) ?? text.is;
}
