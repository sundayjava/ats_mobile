import { PIECES } from '../art/layers.generated';
import { BATCH_SIZE, CLEANUP_REWARD, dayNumber, kindsForDay, LITTER_KINDS, onPitch, sizeAt, spawnLitter, startOfNextDay, touched } from '../litter';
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

  it('drops ten different things, all on the pitch and apart from each other', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const items = spawnLitter(seeded(seed), 1);
      expect(items).toHaveLength(BATCH_SIZE);
      expect(new Set(items.map((i) => i.kind)).size).toBe(BATCH_SIZE);
      expect(new Set(items.map((i) => i.id)).size).toBe(BATCH_SIZE);
      expect(items.every((i) => onPitch(i.x, i.y))).toBe(true);
    }
  });

  it('is caught by a brush that passes close, and missed by one that does not', () => {
    const items = spawnLitter(seeded(5), 1);
    const [a] = items;
    expect(touched(items, a.x, a.y, 10)).toContain(a);
    expect(touched(items, a.x + 400, a.y, 10)).not.toContain(a);
  });

  it('picks the same ten kinds all day and different ones on other days', () => {
    const today = Date.UTC(2026, 11, 24, 12);
    expect(kindsForDay(dayNumber(today))).toEqual(kindsForDay(dayNumber(today + 3600000)));
    expect(kindsForDay(dayNumber(today))).toHaveLength(BATCH_SIZE);
    const seen = new Set<string>();
    for (let d = 0; d < 40; d++) kindsForDay(20000 + d).forEach((k) => seen.add(k));
    expect(seen.size).toBe(LITTER_KINDS.length);
    expect(kindsForDay(20000).join()).not.toBe(kindsForDay(20001).join());
  });

  it('drops the next mess at the start of the next day', () => {
    const noon = new Date(2026, 11, 24, 12, 30).getTime();
    expect(startOfNextDay(noon)).toBe(new Date(2026, 11, 25).getTime());
    expect(startOfNextDay(new Date(2026, 11, 31, 23, 59).getTime())).toBe(new Date(2027, 0, 1).getTime());
  });

  it('looks bigger nearer the viewer', () => {
    expect(sizeAt(460)).toBeGreaterThan(sizeAt(260));
  });
});

describe('picking up', () => {
  beforeEach(() => useGame.setState({ balance: 0, earned: 0, owned: [], litter: [], nextBatchAt: 0, hydrated: true }));

  it('drops a batch when the pitch is clean and the day has come, not before', () => {
    useGame.setState({ nextBatchAt: 5000 });
    useGame.getState().ensureBatch(1000);
    expect(useGame.getState().litter).toHaveLength(0);
    useGame.getState().ensureBatch(6000);
    expect(useGame.getState().litter).toHaveLength(10);
  });

  it('pays nothing for single pieces and the reward only when the whole pitch is clean', () => {
    useGame.getState().ensureBatch(0);
    const ids = useGame.getState().litter.map((i) => i.id);
    expect(useGame.getState().pickUp(ids.slice(0, 9), 100)).toBe(0);
    expect(useGame.getState().balance).toBe(0);
    expect(useGame.getState().litter).toHaveLength(1);
    expect(useGame.getState().nextBatchAt).toBe(0);
    expect(useGame.getState().pickUp(ids.slice(9), 100)).toBe(CLEANUP_REWARD);
    expect(useGame.getState().balance).toBe(CLEANUP_REWARD);
    expect(useGame.getState().earned).toBe(CLEANUP_REWARD);
    expect(useGame.getState().nextBatchAt).toBe(startOfNextDay(100));
    expect(useGame.getState().litter).toHaveLength(0);
  });

  it('pays the reward once, however many times the same piece is reported', () => {
    useGame.getState().ensureBatch(0);
    const ids = useGame.getState().litter.map((i) => i.id);
    useGame.getState().pickUp(ids);
    expect(useGame.getState().pickUp(ids)).toBe(0);
    expect(useGame.getState().balance).toBe(CLEANUP_REWARD);
  });

  it('keeps the pieces picked up so far when the player leaves and comes back', () => {
    useGame.getState().ensureBatch(0);
    const ids = useGame.getState().litter.map((i) => i.id);
    useGame.getState().pickUp(ids.slice(0, 4), 50);
    expect(useGame.getState().litter).toHaveLength(6);
    useGame.getState().ensureBatch(60);
    expect(useGame.getState().litter).toHaveLength(6);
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
