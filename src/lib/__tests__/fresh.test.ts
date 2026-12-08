import { askForFresh, FRESH_WINDOW_MS, freshParam } from '../fresh';

describe('fresh', () => {
  it('adds nothing unless a pull asked, and only once per ask', () => {
    expect(freshParam('k')).toBe('');
    askForFresh('k');
    expect(freshParam('k', 1_000_000)).toMatch(/^&fresh=\d+$/);
    expect(freshParam('k')).toBe('');
  });

  it('gives everyone pulling in the same window the same address, and a new one after it', () => {
    const at = 10 * FRESH_WINDOW_MS;
    askForFresh('a');
    askForFresh('b');
    const first = freshParam('a', at + 100);
    const second = freshParam('b', at + FRESH_WINDOW_MS - 1);
    expect(first).toBe(second);
    askForFresh('a');
    expect(freshParam('a', at + FRESH_WINDOW_MS)).not.toBe(first);
  });

  it('keeps keys apart', () => {
    askForFresh('x');
    expect(freshParam('y')).toBe('');
    expect(freshParam('x')).not.toBe('');
  });
});
