import { isKept } from '../query';
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn() }));

describe('what is kept on the phone', () => {
  it('keeps the lists opened first, tables and countries', () => {
    expect(isKept(['fixtures', '2026-12-02'])).toBe(true);
    expect(isKept(['news'])).toBe(true);
    expect(isKept(['standings', 39])).toBe(true);
    expect(isKept(['countries'])).toBe(true);
  });
  it('keeps a club or competition header, not its heavy parts', () => {
    expect(isKept(['team', 42, 39])).toBe(true);
    expect(isKept(['team', 42, null])).toBe(true);
    expect(isKept(['team', 42, 'season', 39])).toBe(false);
    expect(isKept(['team', 42, 'squad'])).toBe(false);
    expect(isKept(['league', 39])).toBe(true);
    expect(isKept(['league', 39, 'matches'])).toBe(false);
  });
  it('keeps nothing else', () => {
    expect(isKept(['match', 1])).toBe(false);
    expect(isKept(['player', 1])).toBe(false);
  });
});
