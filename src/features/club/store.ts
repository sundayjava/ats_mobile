import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

/**
 * The club the person follows, kept on the phone. No account is needed to pick
 * one; `skipped` remembers that they chose not to, so they aren't asked again
 * on every launch.
 */
export interface Club {
  id: number;
  name: string;
  league: { id: number; name: string; country: string };
}

const KEY = 'ats.club.v1';

interface Saved {
  club: Club | null;
  skipped: boolean;
}

/** A saved value read back from disk: anything damaged is "nothing saved", never a crash. */
export function parseSaved(raw: string | null): Saved {
  const empty: Saved = { club: null, skipped: false };
  if (!raw) return empty;
  try {
    const value = JSON.parse(raw) as { club?: Partial<Club> | null; skipped?: unknown };
    const c = value.club;
    const valid =
      c &&
      Number.isSafeInteger(c.id) &&
      (c.id as number) > 0 &&
      typeof c.name === 'string' &&
      c.name.length > 0 &&
      c.league &&
      Number.isSafeInteger(c.league.id) &&
      typeof c.league.name === 'string' &&
      typeof c.league.country === 'string';
    return { club: valid ? (c as Club) : null, skipped: value.skipped === true };
  } catch {
    return empty;
  }
}

interface ClubState extends Saved {
  ready: boolean;
  load: () => Promise<void>;
  choose: (club: Club) => void;
  skip: () => void;
  clear: () => void;
}

const persist = (saved: Saved) => {
  AsyncStorage.setItem(KEY, JSON.stringify(saved)).catch(() => {
    // Not remembering is fine: it holds for this session.
  });
};

export const useClub = create<ClubState>((set, get) => ({
  club: null,
  skipped: false,
  ready: false,
  load: async () => {
    let raw: string | null = null;
    try {
      raw = await AsyncStorage.getItem(KEY);
    } catch {
      // Nothing readable: start fresh.
    }
    set({ ...parseSaved(raw), ready: true });
  },
  choose: (club) => {
    set({ club, skipped: false });
    persist({ club, skipped: false });
  },
  skip: () => {
    const next = { club: get().club, skipped: true };
    set(next);
    persist(next);
  },
  clear: () => {
    set({ club: null, skipped: false });
    persist({ club: null, skipped: false });
  },
}));
