/**
 * The languages the app is offered in.
 *
 * Everything the person reads is looked up through i18next by key, so adding a
 * language is a translation file and flipping `available` here: no screen is
 * touched. Until then the picker lists the planned ones as "coming soon" and
 * only English can be chosen.
 */
export interface Language {
  code: string;
  /** In its own language, as it should be read by someone who speaks it. */
  name: string;
  available: boolean;
}

export const LANGUAGES: readonly Language[] = [
  { code: 'en', name: 'English', available: true },
  { code: 'fr', name: 'Français', available: false },
  { code: 'es', name: 'Español', available: false },
  { code: 'pt', name: 'Português', available: false },
  { code: 'ar', name: 'العربية', available: false },
] as const;

export const FALLBACK_LANGUAGE = 'en';

/** "system" follows the phone; otherwise a language code the person picked. */
export type LanguageChoice = 'system' | string;

const availableCodes = () => LANGUAGES.filter((l) => l.available).map((l) => l.code);

/** The language to actually use: the choice if it is offered, else the phone's if offered, else English. */
export function resolveLanguage(choice: LanguageChoice, deviceLanguages: readonly string[]): string {
  const offered = availableCodes();
  if (choice !== 'system') {
    return offered.includes(choice) ? choice : FALLBACK_LANGUAGE;
  }
  for (const tag of deviceLanguages) {
    const code = tag.toLowerCase().split(/[-_]/)[0] ?? '';
    if (offered.includes(code)) return code;
  }
  return FALLBACK_LANGUAGE;
}

/** A stored choice read back from disk: anything unknown is "system", never a crash. */
export function parseChoice(raw: unknown): LanguageChoice {
  if (raw === 'system') return 'system';
  return typeof raw === 'string' && LANGUAGES.some((l) => l.code === raw && l.available)
    ? raw
    : 'system';
}
