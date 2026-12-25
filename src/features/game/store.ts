import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { PIECES } from './art/layers.generated';
import { CLEANUP_REWARD, LITTER_KINDS, type LitterItem, spawnLitter, startOfNextDay } from './litter';

const KEY = 'ats.game.v1';

export type BuyResult = 'ok' | 'owned' | 'poor' | 'needs' | 'unknown';

/** Whether a piece can be bought now, and if not why. Pure, so the shop and the tests share one rule. */
export function canBuy(id: string, owned: readonly string[], balance: number): BuyResult {
  const piece = PIECES.find((p) => p.id === id);
  if (!piece) return 'unknown';
  if (owned.includes(id)) return 'owned';
  if (piece.needs.some((n) => !owned.includes(n))) return 'needs';
  return balance + 1e-9 < piece.cost ? 'poor' : 'ok';
}

interface GameState {
  hydrated: boolean;
  /** Dollars to spend. */
  balance: number;
  /** Everything earned so far: what the leaderboards will rank, never what was spent. */
  earned: number;
  owned: string[];
  /** The rubbish on the pitch right now. Empty while the pitch is spotless. */
  litter: LitterItem[];
  /** When the next batch of rubbish is dropped (milliseconds since 1970). */
  nextBatchAt: number;
  hydrate: () => Promise<void>;
  /** Drops a new batch if the pitch is clean and the wait is over. */
  ensureBatch: (now?: number) => void;
  /** Picks up the given pieces. Pays the cleanup reward, and returns it, only when the last piece is gone; otherwise returns 0. */
  pickUp: (ids: readonly string[], now?: number) => number;
  buy: (id: string) => BuyResult;
  /** Testing only (the screen shows these in development builds, never in a release): add dollars, drop new rubbish at once, or start over. */
  devGrant: (amount: number) => void;
  devNewLitter: () => void;
  devReset: () => void;
}

type Saved = Pick<GameState, 'balance' | 'earned' | 'owned' | 'litter' | 'nextBatchAt'>;

const save = (s: Saved) =>
  AsyncStorage.setItem(KEY, JSON.stringify({ balance: s.balance, earned: s.earned, owned: s.owned, litter: s.litter, nextBatchAt: s.nextBatchAt })).catch(
    () => undefined,
  );

const round = (n: number) => Math.round(n * 100) / 100;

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

/** The game's money and what the stadium owns. Kept on the phone for now; the server will become the keeper once rewards count for rankings. */
export const useGame = create<GameState>((set, get) => ({
  hydrated: false,
  balance: 0,
  earned: 0,
  owned: [],
  litter: [],
  nextBatchAt: 0,

  async hydrate() {
    if (get().hydrated) return;
    try {
      const raw = await AsyncStorage.getItem(KEY);
      if (raw) {
        const saved = JSON.parse(raw) as Partial<Saved>;
        const ids = new Set(PIECES.map((p) => p.id));
        set({
          balance: Number.isFinite(saved.balance) ? Math.max(0, saved.balance as number) : 0,
          earned: Number.isFinite(saved.earned) ? Math.max(0, saved.earned as number) : 0,
          owned: Array.isArray(saved.owned) ? saved.owned.filter((id): id is string => typeof id === 'string' && ids.has(id)) : [],
          litter: Array.isArray(saved.litter) ? saved.litter.filter(isLitter) : [],
          nextBatchAt: Number.isFinite(saved.nextBatchAt) ? (saved.nextBatchAt as number) : 0,
        });
      }
    } catch {
      // Unreadable: start fresh.
    }
    set({ hydrated: true });
    get().ensureBatch();
  },

  ensureBatch(now = Date.now()) {
    const { litter, nextBatchAt } = get();
    if (litter.length > 0 || now < nextBatchAt) return;
    set({ litter: spawnLitter(Math.random, now) });
    void save(get());
  },

  pickUp(ids, now = Date.now()) {
    const { litter } = get();
    const taken = litter.filter((i) => ids.includes(i.id));
    if (taken.length === 0) return 0;
    const left = litter.filter((i) => !ids.includes(i.id));
    // The reward comes only once the whole pitch is clean.
    const done = left.length === 0;
    const pay = done ? CLEANUP_REWARD : 0;
    set((s) => ({
      litter: left,
      balance: round(s.balance + pay),
      earned: round(s.earned + pay),
      nextBatchAt: done ? startOfNextDay(now) : s.nextBatchAt,
    }));
    void save(get());
    return pay;
  },

  buy(id) {
    const { owned, balance } = get();
    const result = canBuy(id, owned, balance);
    if (result !== 'ok') return result;
    const piece = PIECES.find((p) => p.id === id)!;
    set({ balance: round(balance - piece.cost), owned: [...owned, id] });
    void save(get());
    return 'ok';
  },

  // The money is added to the balance only, not to what counts as earned, so it can never reach a ranking.
  devGrant(amount) {
    set((s) => ({ balance: round(s.balance + amount) }));
    void save(get());
  },

  devNewLitter() {
    set({ litter: spawnLitter(Math.random, Date.now()), nextBatchAt: 0 });
    void save(get());
  },

  devReset() {
    set({ balance: 0, earned: 0, owned: [], litter: [], nextBatchAt: 0 });
    get().ensureBatch();
    void save(get());
  },
}));
