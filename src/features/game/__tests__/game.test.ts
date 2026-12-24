import { PIECES } from '../art/layers.generated';
import { DOLLARS_PER_ITEM, NEXT_BATCH_MS, onPitch, sizeAt, SPOTLESS_BONUS, spawnLitter, touched } from '../litter';
import { canBuy, useGame } from '../store';

jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
}));

const seeded = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

describe('the litter', () => {
  it('knows what is on the pitch', () => {
    expect(onPitch(400, 360)).toBe(true);
    expect(onPitch(50, 360)).toBe(false);
    expect(onPitch(400, 100)).toBe(false);
  });

  it('drops one of every kind, all on the pitch and apart from each other', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const items = spawnLitter(seeded(seed), 1);
      expect(items).toHaveLength(10);
      expect(new Set(items.map((i) => i.kind)).size).toBe(10);
      expect(new Set(items.map((i) => i.id)).size).toBe(10);
      expect(items.every((i) => onPitch(i.x, i.y))).toBe(true);
    }
  });

  it('is caught by a brush that passes close, and missed by one that does not', () => {
    const items = spawnLitter(seeded(5), 1);
    const [a] = items;
    expect(touched(items, a.x, a.y, 10)).toContain(a);
    expect(touched(items, a.x + 400, a.y, 10)).not.toContain(a);
  });

  it('looks bigger nearer the viewer', () => {
    expect(sizeAt(460)).toBeGreaterThan(sizeAt(260));
  });
});

describe('picking up', () => {
  beforeEach(() => useGame.setState({ balance: 0, earned: 0, owned: [], litter: [], nextBatchAt: 0, hydrated: true }));

  it('drops a batch when the pitch is clean and the wait is over, not before', () => {
    useGame.setState({ nextBatchAt: 5000 });
    useGame.getState().ensureBatch(1000);
    expect(useGame.getState().litter).toHaveLength(0);
    useGame.getState().ensureBatch(6000);
    expect(useGame.getState().litter).toHaveLength(10);
  });

  it('pays for each piece, and adds the bonus for the last one', () => {
    useGame.getState().ensureBatch(0);
    const ids = useGame.getState().litter.map((i) => i.id);
    expect(useGame.getState().pickUp(ids.slice(0, 3), 100)).toBe(3 * DOLLARS_PER_ITEM);
    expect(useGame.getState().nextBatchAt).toBe(0);
    expect(useGame.getState().pickUp(ids.slice(3), 100)).toBe(7 * DOLLARS_PER_ITEM + SPOTLESS_BONUS);
    expect(useGame.getState().balance).toBe(10 * DOLLARS_PER_ITEM + SPOTLESS_BONUS);
    expect(useGame.getState().nextBatchAt).toBe(100 + NEXT_BATCH_MS);
    expect(useGame.getState().litter).toHaveLength(0);
  });

  it('pays nothing twice for the same piece', () => {
    useGame.getState().ensureBatch(0);
    const id = useGame.getState().litter[0].id;
    expect(useGame.getState().pickUp([id])).toBe(DOLLARS_PER_ITEM);
    expect(useGame.getState().pickUp([id])).toBe(0);
    expect(useGame.getState().balance).toBe(DOLLARS_PER_ITEM);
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
