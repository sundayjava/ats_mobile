import { LANGUAGES, parseChoice, resolveLanguage } from '../languages';

describe('choosing the language to show', () => {
  it('follows the phone when it speaks an offered language', () => {
    expect(resolveLanguage('system', ['en-NG'])).toBe('en');
    expect(resolveLanguage('system', ['en_GB'])).toBe('en');
  });

  it('falls back to English when the phone speaks none we offer', () => {
    expect(resolveLanguage('system', ['fr-FR', 'de-DE'])).toBe('en');
    expect(resolveLanguage('system', [])).toBe('en');
  });

  it('uses the first of the phone\'s languages that is offered', () => {
    expect(resolveLanguage('system', ['de-DE', 'en-US'])).toBe('en');
  });

  it('uses the person\'s own choice when it is offered, English when it is not yet', () => {
    expect(resolveLanguage('en', ['fr-FR'])).toBe('en');
    // French is planned but not available: choosing it can't break the app.
    expect(resolveLanguage('fr', ['fr-FR'])).toBe('en');
    expect(resolveLanguage('zz', [])).toBe('en');
  });

  it('only offers English for now, and lists the rest as coming', () => {
    expect(LANGUAGES.filter((l) => l.available).map((l) => l.code)).toEqual(['en']);
    expect(LANGUAGES.filter((l) => !l.available).length).toBeGreaterThan(0);
  });

  it('reads a saved choice back safely', () => {
    expect(parseChoice('system')).toBe('system');
    expect(parseChoice('en')).toBe('en');
    expect(parseChoice('fr')).toBe('system'); // not available yet
    expect(parseChoice('<script>')).toBe('system');
    expect(parseChoice(null)).toBe('system');
    expect(parseChoice(42)).toBe('system');
  });
});
