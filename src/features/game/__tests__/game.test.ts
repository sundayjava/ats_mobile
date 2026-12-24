import { PIECES } from '../art/layers.generated';
import { cleanliness, createField, grow, onPitch, quantise, wipe } from '../mud';
import { canBuy } from '../store';

jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
}));

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe('the pitch', () => {
  it('knows what is on it', () => {
    expect(onPitch(400, 360)).toBe(true);
    expect(onPitch(50, 360)).toBe(false);
    expect(onPitch(400, 100)).toBe(false);
  });

  it('starts partly muddy, with only patches that lie on the pitch', () => {
    const cells = createField(seeded(3));
    expect(cells.length).toBeGreaterThan(150);
    expect(cells.every((c) => onPitch(c.cx, c.cy))).toBe(true);
    const c = cleanliness(cells);
    expect(c).toBeGreaterThan(0.2);
    expect(c).toBeLessThan(0.9);
  });

  it('wipes mud away and says how much, more at the centre of the brush', () => {
    const cells = [
      { cx: 400, cy: 360, level: 1 },
      { cx: 420, cy: 360, level: 1 },
      { cx: 600, cy: 360, level: 1 },
    ];
    const removed = wipe(cells, 400, 360, 30, 0.5);
    expect(cells[0].level).toBeLessThan(cells[1].level);
    expect(cells[2].level).toBe(1);
    expect(removed).toBeCloseTo(1 - cells[0].level + (1 - cells[1].level), 6);
  });

  it('never goes below clean or above thick mud', () => {
    const cells = [{ cx: 400, cy: 360, level: 0.1 }];
    expect(wipe(cells, 400, 360, 30, 5)).toBeCloseTo(0.1, 6);
    expect(cells[0].level).toBe(0);
    grow(cells, 50, 0.5, () => 0);
    expect(cells[0].level).toBe(1);
  });

  it('draws mud in quarter steps', () => {
    expect(quantise(0)).toBe(0);
    expect(quantise(0.1)).toBe(0);
    expect(quantise(0.13)).toBe(1);
    expect(quantise(1)).toBe(4);
  });
});

describe('the shop', () => {
  it('has every piece the artwork has, each needing only pieces drawn before it', () => {
    const seen = new Set<string>();
    for (const p of PIECES) {
      expect(p.needs.every((n) => seen.has(n))).toBe(true);
      expect(p.cost).toBeGreaterThan(0);
      seen.add(p.id);
    }
  });

  it('refuses what is owned, unaffordable, or missing a part', () => {
    expect(canBuy('nothing', [], 9999)).toBe('unknown');
    expect(canBuy('lines', ['lines'], 9999)).toBe('owned');
    expect(canBuy('lines', [], 5)).toBe('poor');
    expect(canBuy('lines', [], 100)).toBe('ok');
    expect(canBuy('roof', [], 9999)).toBe('needs');
    expect(canBuy('roof', ['mainStand'], 9999)).toBe('ok');
  });
});
