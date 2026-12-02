import { parseThemeChoice } from '../store';

describe('the saved theme choice', () => {
  it('keeps light and dark', () => {
    expect(parseThemeChoice('light')).toBe('light');
    expect(parseThemeChoice('dark')).toBe('dark');
  });

  it('follows the phone for anything else', () => {
    expect(parseThemeChoice('system')).toBe('system');
    for (const bad of [null, undefined, '', 'Dark', 'blue', 3, {}]) expect(parseThemeChoice(bad)).toBe('system');
  });
});
