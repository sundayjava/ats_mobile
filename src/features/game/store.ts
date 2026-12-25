import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { ApiError } from '@/lib/api';

import { PIECES } from './art/layers.generated';
import { buyPiece, completeRound, fetchWallet, grantTestCents, resetTestWallet, startRound, type Wallet } from './api';
import { LITTER_KINDS, type LitterItem, localDay, spawnLitter, startOfNextDay } from './litter';

const KEY = 'ats.game.v2';

export type BuyResult = 'ok' | 'owned' | 'poor' | 'needs' | 'unknown' | 'network' | 'error';

/** Whether a piece can be bought now, and if not why. Pure, so the shop and the tests share one rule. */
export function canBuy(id: string, owned: readonly string[], balance: number): BuyResult {
  const piece = PIECES.find((p) => p.id === id);
  if (!piece) return 'unknown';
  if (owned.includes(id)) return 'owned';
  if (piece.needs.some((n) => !owned.includes(n))) return 'needs';
  return balance + 1e-9 < piece.cost ? 'poor' : 'ok';
}

/** Where the cleanup reward is: nothing to claim, being claimed, or the claim could not reach the server. */
export type ClaimState = 'idle' | 'claiming' | 'failed';

interface GameState {
  hydrated: boolean;
  /** Whose game this is. The server keeps the money; this phone keeps a copy to show while offline. */
  userId: string | null;
  /** Dollars to spend. */
  balance: number;
  /** Everything earned by playing (test money excluded): what the leaderboards will rank. */
  earned: number;
  owned: string[];
  /** The last day whose pitch was cleaned and paid for. */
  cleanDay: string | null;
  /** The rubbish on the pitch right now. Empty while the pitch is spotless. */
  litter: LitterItem[];
  /** The day that rubbish belongs to. */
  litterDay: string | null;
  /** When the next day's mess is dropped (milliseconds since 1970). */
  nextBatchAt: number;
  claim: ClaimState;
  /** Dollars the last cleanup paid, and a counter that goes up each time, so the screen can say so once. */
  lastReward: { dollars: number; n: number } | null;
  hydrate: (userId: string) => Promise<void>;
  refresh: () => Promise<void>;
  ensureBatch: (now?: number) => void;
  pickUp: (ids: readonly string[]) => void;
  claimReward: () => Promise<void>;
  buy: (id: string) => Promise<BuyResult>;
  /** Testing only (the screen shows these in development builds, never in a release). Return an error message, or null. */
  devGrant: (dollars: number) => Promise<string | null>;
  devNewLitter: () => void;
  devReset: () => Promise<string | null>;
}

type Saved = Pick<GameState, 'userId' | 'balance' | 'earned' | 'owned' | 'cleanDay' | 'litter' | 'litterDay'>;

const save = (s: Saved) =>
  AsyncStorage.setItem(
    KEY,
    JSON.stringify({ userId: s.userId, balance: s.balance, earned: s.earned, owned: s.owned, cleanDay: s.cleanDay, litter: s.litter, litterDay: s.litterDay }),
  ).catch(() => undefined);

const isLitter = (v: unknown): v is LitterItem => {
  const i = v as Partial<LitterItem> | null;
  return (
    !!i &&
    typeof i.id === 'string' &&
    (LITTER_KINDS as readonly string[]).includes(i.kind as string) &&
    Number.isFinite(i.x) &&
    Number.isFinite(i.y) &&
    Number.isFinite(i.angle)
  );
};

const fromWallet = (w: Wallet) => ({
  balance: w.balanceCents / 100,
  earned: w.earnedCents / 100,
  owned: w.owned.filter((id) => PIECES.some((p) => p.id === id)),
  cleanDay: w.cleanDay,
});

const NOT_A_TESTER = 'Your account is not on the server’s list of testers (GAME_TEST_EMAILS).';

let retry: ReturnType<typeof setTimeout> | null = null;

export const useGame = create<GameState>((set, get) => ({
  hydrated: false,
  userId: null,
  balance: 0,
  earned: 0,
  owned: [],
  cleanDay: null,
  litter: [],
  litterDay: null,
  nextBatchAt: 0,
  claim: 'idle',
  lastReward: null,

  async hydrate(userId) {
    // Someone else's game, or a first time: start from nothing, then show what this phone kept for this player.
    if (get().userId !== userId) {
      set({
        hydrated: false,
        userId,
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
    }
    try {
      const raw = await AsyncStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<Saved>;
        if (saved.userId === userId) {
          set({
            balance: Number.isFinite(saved.balance) ? Math.max(0, saved.balance as number) : 0,
            earned: Number.isFinite(saved.earned) ? Math.max(0, saved.earned as number) : 0,
            owned: Array.isArray(saved.owned) ? saved.owned.filter((id): id is string => PIECES.some((p) => p.id === id)) : [],
            cleanDay: typeof saved.cleanDay === 'string' ? saved.cleanDay : null,
            litter: Array.isArray(saved.litter) ? saved.litter.filter(isLitter) : [],
            litterDay: typeof saved.litterDay === 'string' ? saved.litterDay : null,
          });
        }
      }
    } catch {
      // Unreadable: the server's copy below is the one that counts anyway.
    }
    set({ hydrated: true });
    get().ensureBatch();
    await get().refresh();
  },

  /** Asks the server for the truth: the money, the stadium, and whether today's pitch is already done. */
  async refresh() {
    try {
      const wallet = await fetchWallet();
      set(fromWallet(wallet));
      void save(get());
      get().ensureBatch();
      const today = localDay(Date.now());
      if (get().cleanDay !== today) {
        void startRound(today).catch(() => undefined);
        // Everything was picked up before the phone could tell the server: tell it now.
        if (get().litter.length === 0 && get().litterDay === today && get().claim === 'idle') void get().claimReward();
      }
    } catch {
      // Offline: carry on with the copy this phone has.
    }
  },

  ensureBatch(now = Date.now()) {
    const today = localDay(now);
    const { cleanDay, litterDay, litter } = get();
    if (cleanDay === today) {
      if (litter.length > 0 || litterDay !== today) set({ litter: [], litterDay: today });
      set({ nextBatchAt: startOfNextDay(now) });
      return;
    }
    if (litterDay !== today) {
      set({ litter: spawnLitter(Math.random, now), litterDay: today, nextBatchAt: 0, claim: 'idle' });
      void save(get());
      void startRound(today).catch(() => undefined);
    }
  },

  pickUp(ids) {
    const { litter } = get();
    if (!litter.some((i) => ids.includes(i.id))) return;
    const left = litter.filter((i) => !ids.includes(i.id));
    set({ litter: left });
    void save(get());
    if (left.length === 0) void get().claimReward();
  },

  /** The pitch is clean: the server pays the reward. A reward that comes too quickly is asked for again a moment later. */
  async claimReward() {
    if (get().claim === 'claiming') return;
    const today = localDay(Date.now());
    set({ claim: 'claiming' });
    try {
      await startRound(today);
      const result = await completeRound(today);
      set({ ...fromWallet(result), claim: 'idle', nextBatchAt: startOfNextDay(Date.now()) });
      if (result.rewardCents > 0) set((s) => ({ lastReward: { dollars: result.rewardCents / 100, n: (s.lastReward?.n ?? 0) + 1 } }));
      void save(get());
    } catch (error) {
      if (error instanceof ApiError && error.status === 400 && /quick/i.test(error.message)) {
        set({ claim: 'idle' });
        if (retry) clearTimeout(retry);
        retry = setTimeout(() => void get().claimReward(), 3000);
        return;
      }
      if (__DEV__) console.warn('[game] reward not collected', error instanceof ApiError ? `${error.status} ${error.message}` : error);
      set({ claim: 'failed' });
    }
  },

  async buy(id) {
    const before = canBuy(id, get().owned, get().balance);
    if (before !== 'ok') return before;
    try {
      const wallet = await buyPiece(id);
      set(fromWallet(wallet));
      void save(get());
      return 'ok';
    } catch (error) {
      if (!(error instanceof ApiError)) return 'error';
      if (error.isNetwork) return 'network';
      if (error.status === 409) {
        void get().refresh();
        return 'owned';
      }
      if (/enough/i.test(error.message)) return 'poor';
      if (/needs/i.test(error.message)) return 'needs';
      return 'error';
    }
  },

  async devGrant(dollars) {
    try {
      set(fromWallet(await grantTestCents(Math.round(dollars * 100))));
      void save(get());
      return null;
    } catch (error) {
      return error instanceof ApiError && error.status === 403 ? NOT_A_TESTER : 'Could not add test dollars.';
    }
  },

  devNewLitter() {
    set({ litter: spawnLitter(Math.random, Date.now()), litterDay: localDay(Date.now()), claim: 'idle' });
    void save(get());
  },

  async devReset() {
    try {
      set({ ...fromWallet(await resetTestWallet()), litter: [], litterDay: null, nextBatchAt: 0, claim: 'idle' });
      get().ensureBatch();
      void save(get());
      return null;
    } catch (error) {
      return error instanceof ApiError && error.status === 403 ? NOT_A_TESTER : 'Could not reset.';
    }
  },
}));
