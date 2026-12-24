import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import { PIECES } from './art/layers.generated';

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
  hydrate: () => Promise<void>;
  earn: (amount: number) => void;
  buy: (id: string) => BuyResult;
}

type Saved = Pick<GameState, 'balance' | 'earned' | 'owned'>;

const save = (s: Saved) => AsyncStorage.setItem(KEY, JSON.stringify({ balance: s.balance, earned: s.earned, owned: s.owned })).catch(() => undefined);

const round = (n: number) => Math.round(n * 100) / 100;

/** The game's money and what the stadium owns. Kept on the phone for now; the server will become the keeper once rewards count for rankings. */
export const useGame = create<GameState>((set, get) => ({
  hydrated: false,
  balance: 0,
  earned: 0,
  owned: [],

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
        });
      }
    } catch {
      // Unreadable: start fresh.
    }
    set({ hydrated: true });
  },

  earn(amount) {
    if (!(amount > 0)) return;
    set((s) => ({
      balance: round(s.balance + amount),
      earned: round(s.earned + amount),
    }));
    void save(get());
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
}));
