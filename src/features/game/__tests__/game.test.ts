import { PIECES } from '../art/layers.generated';
import { BATCH_SIZE, dayNumber, kindsForDay, LITTER_KINDS, localDay, onPitch, sizeAt, spawnLitter, startOfNextDay, touched } from '../litter';
import { canBuy, useGame } from '../store';
import * as api from '../api';
import type { Wallet } from '../api';
import { ApiError } from '@/lib/api';

const mocked = jest.mocked(api);

jest.mock('../api');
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

describe('the game on the phone', () => {
  const wallet = (over: Partial<Wallet> = {}): Wallet => ({
    balanceCents: 0,
    earnedCents: 0,
    owned: [],
    cleanDay: null,
    lockedDay: null,
    fines: [],
    favourite: null,
    serverTime: '',
    ...over,
  });
  const day = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();
  const reset = () => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    mocked.fetchWallet.mockResolvedValue(wallet());
    mocked.startRound.mockResolvedValue({ day: '', alreadyCleaned: false, startedAt: null });
    useGame.setState({
      hydrated: true,
      userId: 'u1',
      balance: 0,
      earned: 0,
      owned: [],
      cleanDay: null,
      litter: [],
      litterDay: null,
      nextBatchAt: 0,
      claim: 'idle',
      lastReward: null,
    });
  };
  beforeEach(reset);
  afterEach(() => jest.useRealTimers());

  it('drops one mess a day and does not drop it again the same day', () => {
    const monday = day(2026, 12, 21);
    useGame.getState().ensureBatch(monday);
    const first = useGame.getState().litter;
    expect(first).toHaveLength(BATCH_SIZE);
    useGame.getState().ensureBatch(monday + 3600_000);
    expect(useGame.getState().litter).toBe(first);
    useGame.getState().ensureBatch(day(2026, 12, 22));
    expect(useGame.getState().litter).not.toBe(first);
    expect(useGame.getState().litter).toHaveLength(BATCH_SIZE);
  });

  it('leaves the pitch spotless on a day the server says is already cleaned', () => {
    const now = day(2026, 12, 21);
    useGame.setState({ cleanDay: localDay(now) });
    useGame.getState().ensureBatch(now);
    expect(useGame.getState().litter).toHaveLength(0);
    expect(useGame.getState().nextBatchAt).toBe(startOfNextDay(now));
  });

  it('asks the server for nothing until the last piece is picked up, then collects the reward once', async () => {
    jest.setSystemTime(day(2026, 12, 21));
    useGame.getState().ensureBatch();
    const ids = useGame.getState().litter.map((i) => i.id);
    mocked.completeRound.mockResolvedValue({ ...wallet({ balanceCents: 2500, earnedCents: 2500, cleanDay: localDay(Date.now()) }), rewardCents: 2500 });

    useGame.getState().pickUp(ids.slice(0, 9));
    expect(mocked.completeRound).not.toHaveBeenCalled();
    expect(useGame.getState().litter).toHaveLength(1);

    useGame.getState().pickUp(ids.slice(9));
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
    expect(mocked.completeRound).toHaveBeenCalledTimes(1);
    expect(useGame.getState().balance).toBe(25);
    expect(useGame.getState().earned).toBe(25);
    expect(useGame.getState().lastReward?.dollars).toBe(25);
    expect(useGame.getState().claim).toBe('idle');
  });

  it('keeps the player informed when the reward cannot be collected, and can try again', async () => {
    jest.setSystemTime(day(2026, 12, 21));
    mocked.completeRound.mockRejectedValueOnce(new ApiError('offline', 0));
    await useGame.getState().claimReward();
    expect(useGame.getState().claim).toBe('failed');
    mocked.completeRound.mockResolvedValueOnce({ ...wallet({ balanceCents: 2500, earnedCents: 2500, cleanDay: localDay(Date.now()) }), rewardCents: 2500 });
    await useGame.getState().claimReward();
    expect(useGame.getState().claim).toBe('idle');
    expect(useGame.getState().balance).toBe(25);
  });

  it('asks again a moment later when the server says the cleanup was too quick', async () => {
    jest.setSystemTime(day(2026, 12, 21));
    mocked.completeRound.mockRejectedValueOnce(new ApiError('That was too quick. Keep cleaning.', 400));
    await useGame.getState().claimReward();
    expect(useGame.getState().claim).toBe('claiming');
    mocked.completeRound.mockResolvedValue({ ...wallet({ balanceCents: 2500, earnedCents: 2500, cleanDay: localDay(Date.now()) }), rewardCents: 2500 });
    await jest.advanceTimersByTimeAsync(3100);
    expect(mocked.completeRound).toHaveBeenCalledTimes(2);
    expect(useGame.getState().balance).toBe(25);
  });

  it('buys through the server and shows what the server says', async () => {
    useGame.setState({ balance: 500 });
    mocked.buyPiece.mockResolvedValue(wallet({ balanceCents: 40000, owned: ['lines'] }));
    expect(await useGame.getState().buy('lines')).toBe('ok');
    expect(useGame.getState().balance).toBe(400);
    expect(useGame.getState().owned).toEqual(['lines']);
  });

  it('does not bother the server when the answer is already known', async () => {
    useGame.setState({ balance: 5 });
    expect(await useGame.getState().buy('lines')).toBe('poor');
    expect(await useGame.getState().buy('roof')).toBe('needs');
    expect(await useGame.getState().buy('nothing')).toBe('unknown');
    expect(mocked.buyPiece).not.toHaveBeenCalled();
  });

  it('shows a purchase at once and takes it back, with the reason, when the server refuses', async () => {
    useGame.setState({ balance: 500 });
    mocked.buyPiece.mockRejectedValueOnce(new ApiError('offline', 0));
    const cost = PIECES.find((p) => p.id === 'lines')?.cost ?? 0;
    mocked.fetchWallet.mockResolvedValue(wallet({ balanceCents: 50000 }));
    const bought = useGame.getState().buy('lines');
    expect(useGame.getState().owned).toEqual(['lines']);
    expect(useGame.getState().balance).toBe(500 - cost);
    expect(await bought).toBe('ok');
    await jest.advanceTimersByTimeAsync(0);
    expect(useGame.getState().owned).toEqual([]);
    expect(useGame.getState().balance).toBe(500);
    expect(useGame.getState().problem?.kind).toBe('network');
  });

  it('shows the cleanup reward the moment the pitch is clean, before the server answers', () => {
    jest.setSystemTime(day(2026, 12, 21));
    mocked.completeRound.mockReturnValue(new Promise(() => undefined));
    useGame.getState().ensureBatch();
    useGame.getState().pickUp(useGame.getState().litter.map((i) => i.id));
    expect(useGame.getState().balance).toBe(25);
    expect(useGame.getState().lastReward?.dollars).toBe(25);
  });

  const fine = { id: 'f1', card: 'YELLOW' as const, player: 'A Player', minute: 40, teamName: 'Team', amountCents: 500 };

  it('stops the shop and the cleaning while a fine is unpaid', async () => {
    jest.setSystemTime(day(2026, 12, 21));
    useGame.getState().ensureBatch();
    useGame.setState({ balance: 500, fines: [fine] });
    expect(await useGame.getState().buy('lines')).toBe('fined');
    const before = useGame.getState().litter.length;
    useGame.getState().pickUp(useGame.getState().litter.map((i) => i.id));
    expect(useGame.getState().litter).toHaveLength(before);
  });

  it('pays a fine at once, never more than the balance, and gives it back when the server cannot be reached', async () => {
    useGame.setState({ balance: 3, fines: [fine] });
    mocked.payFineOnServer.mockRejectedValueOnce(new ApiError('offline', 0));
    await useGame.getState().pay('f1');
    expect(useGame.getState().fines).toHaveLength(1);
    expect(useGame.getState().balance).toBe(3);

    mocked.payFineOnServer.mockResolvedValueOnce(wallet({ balanceCents: 0 }));
    await useGame.getState().pay('f1');
    expect(useGame.getState().fines).toHaveLength(0);
    expect(useGame.getState().balance).toBe(0);
  });

  it('sends the player off for the day when a red card is paid', async () => {
    jest.setSystemTime(day(2026, 12, 21));
    useGame.setState({ balance: 50, fines: [{ ...fine, card: 'RED', amountCents: 1500 }] });
    mocked.payFineOnServer.mockReturnValue(new Promise(() => undefined));
    void useGame.getState().pay('f1');
    expect(useGame.getState().lockedDay).toBe(localDay(Date.now()));
    expect(useGame.getState().balance).toBe(35);
    useGame.getState().ensureBatch();
    useGame.getState().pickUp(useGame.getState().litter.map((i) => i.id));
    expect(useGame.getState().litter.length).toBe(BATCH_SIZE);
  });

  it('keeps the team the server says, and says why a change is refused', async () => {
    mocked.setFavouriteTeam.mockResolvedValueOnce(wallet({ favourite: { teamId: 33, teamName: 'United', since: null } }));
    expect(await useGame.getState().chooseTeam(33, 'United')).toBeNull();
    expect(useGame.getState().favourite?.teamName).toBe('United');
    mocked.setFavouriteTeam.mockRejectedValueOnce(new ApiError('You can change your team once every 30 days.', 409));
    expect(await useGame.getState().chooseTeam(40, 'Other')).toMatch(/30 days/);
    expect(useGame.getState().favourite?.teamName).toBe('United');
  });

  it('lets the referee wear only a kit that is free or owned', () => {
    useGame.setState({ owned: [], outfit: 'classic' });
    useGame.getState().wear('ref_red');
    expect(useGame.getState().outfit).toBe('classic');
    useGame.setState({ owned: ['ref_red'] });
    useGame.getState().wear('ref_red');
    expect(useGame.getState().outfit).toBe('ref_red');
    useGame.getState().wear('classic');
    expect(useGame.getState().outfit).toBe('classic');
  });

  it('sells the gold kit only after the legend kit, like any other piece', () => {
    expect(canBuy('ref_gold', [], 1000)).toBe('needs');
    expect(canBuy('ref_gold', ['ref_white'], 1000)).toBe('ok');
    expect(canBuy('ref_red', [], 10)).toBe('poor');
  });

  it('shows the server copy when the phone opens a game, and starts clean for a different player', async () => {
    mocked.fetchWallet.mockResolvedValue(wallet({ balanceCents: 1234, earnedCents: 5000, owned: ['lines', 'ghost'] }));
    await useGame.getState().hydrate('u1');
    expect(useGame.getState().balance).toBe(12.34);
    expect(useGame.getState().earned).toBe(50);
    expect(useGame.getState().owned).toEqual(['lines']);

    mocked.fetchWallet.mockRejectedValue(new ApiError('offline', 0));
    await useGame.getState().hydrate('u2');
    expect(useGame.getState().userId).toBe('u2');
    expect(useGame.getState().balance).toBe(0);
    expect(useGame.getState().owned).toEqual([]);
  });

  it('says plainly when the account is not a tester', async () => {
    mocked.grantTestCents.mockRejectedValueOnce(new ApiError('Test tools are not available.', 403));
    expect(await useGame.getState().devGrant(500)).toMatch(/testers/);
    mocked.grantTestCents.mockResolvedValueOnce(wallet({ balanceCents: 50000 }));
    expect(await useGame.getState().devGrant(500)).toBeNull();
    expect(useGame.getState().balance).toBe(500);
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
