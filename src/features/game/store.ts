import AsyncStorage from '@react-native-async-storage/async-storage';

import { create } from 'zustand';

import { ApiError } from '@/lib/api';

import { GAME_KEYS } from './local-data';

import {
  buyPiece,
  completeRound,
  fetchWallet,
  grantTestCents,
  payFineOnServer,
  resetTestWallet,
  setFavouriteTeam,
  startRound,
  testFine,
  type Fine,
  type Wallet,
} from './api';
import { CATALOG, FREE_OUTFIT, outfitById } from './outfits';
import { CLEANUP_REWARD, LITTER_KINDS, type LitterItem, localDay, spawnLitter, startOfNextDay } from './litter';

const KEY = GAME_KEYS.state;

export type BuyResult = 'fined' | 'ok' | 'owned' | 'poor' | 'needs' | 'unknown' | 'network' | 'error';

/** Whether a piece can be bought now, and if not why. Pure, so the shop and the tests share one rule. */
export function canBuy(id: string, owned: readonly string[], balance: number): BuyResult {
  const piece = CATALOG.find((p) => p.id === id);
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
  /** The kit the referee wears (kept on this phone). */
  outfit: string;
  /** Fines to pay (nothing can be bought or earned until they are), and the day a red card ends. */
  fines: Fine[];
  lockedDay: string | null;
  favourite: Wallet['favourite'];
  /** The rubbish on the pitch right now. Empty while the pitch is spotless. */
  litter: LitterItem[];
  /** The day that rubbish belongs to. */
  litterDay: string | null;
  /** When the next day's mess is dropped (milliseconds since 1970). */
  nextBatchAt: number;
  claim: ClaimState;
  /** Dollars the last cleanup paid, and a counter that goes up each time, so the screen can say so once. */
  lastReward: { dollars: number; n: number } | null;
  /** The last purchase the server turned down (it was shown as bought at once, then taken back). */
  problem: { kind: BuyResult; n: number } | null;
  hydrate: (userId: string) => Promise<void>;
  refresh: () => Promise<void>;
  ensureBatch: (now?: number) => void;
  pickUp: (ids: readonly string[]) => void;
  claimReward: (attempt?: number) => Promise<void>;
  pay: (id: string) => Promise<void>;
  wear: (id: string) => void;
  chooseTeam: (teamId: number, teamName: string) => Promise<string | null>;
  devFine: (card: Fine['card']) => Promise<string | null>;
  buy: (id: string) => Promise<BuyResult>;
  /** Testing only (the screen shows these in development builds, never in a release). Return an error message, or null. */
  devGrant: (dollars: number) => Promise<string | null>;
  devNewLitter: () => void;
  devReset: () => Promise<string | null>;
}

type Saved = Pick<GameState, 'userId' | 'balance' | 'earned' | 'owned' | 'cleanDay' | 'outfit' | 'litter' | 'litterDay'>;

const save = (s: Saved) =>
  AsyncStorage.setItem(
    KEY,
    JSON.stringify({
      userId: s.userId,
      balance: s.balance,
      earned: s.earned,
      owned: s.owned,
      cleanDay: s.cleanDay,
      outfit: s.outfit,
      litter: s.litter,
      litterDay: s.litterDay,
    }),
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
  fines: w.fines ?? [],
  lockedDay: w.lockedDay ?? null,
  favourite: w.favourite ?? null,
  balance: w.balanceCents / 100,
  earned: w.earnedCents / 100,
  owned: w.owned.filter((id) => CATALOG.some((p) => p.id === id)),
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
  outfit: FREE_OUTFIT.id,
  fines: [],
  lockedDay: null,
  favourite: null,
  litter: [],
  litterDay: null,
  nextBatchAt: 0,
  claim: 'idle',
  lastReward: null,
  problem: null,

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
        outfit: FREE_OUTFIT.id,
        fines: [],
        lockedDay: null,
        favourite: null,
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
            owned: Array.isArray(saved.owned) ? saved.owned.filter((id): id is string => CATALOG.some((p) => p.id === id)) : [],
            cleanDay: typeof saved.cleanDay === 'string' ? saved.cleanDay : null,
            outfit: outfitById(saved.outfit).id,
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
      if (get().claim === 'idle') set(fromWallet(wallet));
      else set({ owned: fromWallet(wallet).owned });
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
    const { litter, fines, lockedDay } = get();
    if (fines.length > 0 || lockedDay === localDay(Date.now())) return;
    if (!litter.some((i) => ids.includes(i.id))) return;
    const left = litter.filter((i) => !ids.includes(i.id));
    set({ litter: left });
    void save(get());
    if (left.length === 0) void get().claimReward();
  },

  /**
   * The pitch is clean. The reward shows at once; the server is told in the background and its answer replaces the
   * guess. If the server refuses for good, the reward is taken back; if it cannot be reached, "Try again" appears.
   */
  async claimReward(attempt = 0) {
    if (attempt === 0 && get().claim === 'claiming') return;
    const today = localDay(Date.now());
    if (attempt === 0 && get().cleanDay !== today) {
      const dollars = CLEANUP_REWARD;
      set((s) => ({
        balance: s.balance + dollars,
        earned: s.earned + dollars,
        cleanDay: today,
        nextBatchAt: startOfNextDay(Date.now()),
        lastReward: { dollars, n: (s.lastReward?.n ?? 0) + 1 },
      }));
      void save(get());
    }
    set({ claim: 'claiming' });
    const again = (ms: number) => {
      if (retry) clearTimeout(retry);
      retry = setTimeout(() => void get().claimReward(attempt + 1), ms);
    };
    try {
      const result = await completeRound(today);
      set({ ...fromWallet(result), claim: 'idle', nextBatchAt: startOfNextDay(Date.now()) });
      void save(get());
    } catch (error) {
      if (__DEV__) console.warn('[game] reward not collected', error instanceof ApiError ? `${error.status} ${error.message}` : error);
      if (error instanceof ApiError && error.status === 400 && attempt < 4) {
        // Too quick, or the server never heard the round began: tell it, wait a moment, ask again.
        if (/start/i.test(error.message)) await startRound(today).catch(() => undefined);
        again(/quick/i.test(error.message) ? 3000 : 8500);
        return;
      }
      set({ claim: 'failed' });
    }
  },

  /** Shows the piece as built at once; the server confirms in the background and the purchase is taken back if it refuses. */
  async buy(id) {
    if (get().fines.length > 0) return 'fined';
    const before = canBuy(id, get().owned, get().balance);
    if (before !== 'ok') return before;
    const cost = CATALOG.find((p) => p.id === id)?.cost ?? 0;
    set((s) => ({ balance: Math.max(0, s.balance - cost), owned: [...s.owned, id] }));
    void save(get());
    const undo = (kind: BuyResult) => {
      set((s) => ({ balance: s.balance + cost, owned: s.owned.filter((o) => o !== id), problem: { kind, n: (s.problem?.n ?? 0) + 1 } }));
      void save(get());
      void get().refresh();
    };
    void buyPiece(id).then(
      (wallet) => {
        set(fromWallet(wallet));
        void save(get());
      },
      (error: unknown) => {
        if (error instanceof ApiError && error.status === 409) return void get().refresh();
        if (!(error instanceof ApiError)) return undo('error');
        if (error.isNetwork) return undo('network');
        undo(/enough/i.test(error.message) ? 'poor' : /needs/i.test(error.message) ? 'needs' : 'error');
      },
    );
    return 'ok';
  },

  /** Tapping the fine pays it at once; the server confirms, and gives it back (with the fine) if it cannot be reached. */
  async pay(id) {
    const fine = get().fines.find((f) => f.id === id);
    if (!fine) return;
    const take = Math.min(fine.amountCents / 100, get().balance);
    const before = { balance: get().balance, fines: get().fines, lockedDay: get().lockedDay };
    set((s) => ({ balance: s.balance - take, fines: s.fines.filter((f) => f.id !== id), lockedDay: fine.card === 'RED' ? localDay(Date.now()) : s.lockedDay }));
    try {
      set(fromWallet(await payFineOnServer(id, localDay(Date.now()))));
      void save(get());
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) return void get().refresh();
      set(before);
    }
  },

  /** Puts a kit on the referee: the free one, or one you own. */
  wear(id) {
    const outfit = outfitById(id);
    if (outfit.id !== FREE_OUTFIT.id && !get().owned.includes(outfit.id)) return;
    set({ outfit: outfit.id });
    void save(get());
  },

  async chooseTeam(teamId, teamName) {
    try {
      set(fromWallet(await setFavouriteTeam(teamId, teamName)));
      return null;
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) return error.message;
      return error instanceof ApiError && error.isNetwork ? 'No connection. Check your internet and try again.' : 'That did not work. Please try again.';
    }
  },

  async devFine(card) {
    try {
      set(fromWallet(await testFine(card)));
      return null;
    } catch (error) {
      return error instanceof ApiError && error.status === 403 ? NOT_A_TESTER : 'Could not add a test fine.';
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
