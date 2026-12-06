import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

/**
 * The clubs the person follows, kept on the phone. No account is needed to
 * follow; `skipped` remembers that they chose not to, so they aren't asked
 * again on every launch.
 *
 * The FIRST club is "your club": pinned first on Matches and the one the
 * notification wording talks about. The rest are followed alongside it.
 */
export interface Club {
  id: number;
  name: string;
  league: { id: number; name: string; country: string };
}

/**
 * The most clubs anyone can follow. Not a technical limit (the server allows
 * far more): past about ten, the alerts come so often that people switch
 * notifications off altogether, which loses them for good.
 */
export const MAX_FOLLOWED = 10;

const KEY = 'ats.clubs.v2';
/** Before several clubs could be followed, one was saved here. Read once, to carry it over. */
const LEGACY_KEY = 'ats.club.v1';

interface Saved {
  clubs: Club[];
  skipped: boolean;
}

const isClub = (c: unknown): c is Club => {
  const club = c as Partial<Club> | null;
  return (
    !!club &&
    Number.isSafeInteger(club.id) &&
    (club.id as number) > 0 &&
    typeof club.name === 'string' &&
    club.name.length > 0 &&
    !!club.league &&
    Number.isSafeInteger(club.league.id) &&
    typeof club.league.name === 'string' &&
    typeof club.league.country === 'string'
  );
};

/** A list of clubs made safe: only valid ones, each once, in order, and no more than the limit. */
export function cleanClubs(list: readonly unknown[]): Club[] {
  const seen = new Set<number>();
  const out: Club[] = [];
  for (const item of list) {
    if (!isClub(item) || seen.has(item.id)) continue;
    seen.add(item.id);
    out.push({ id: item.id, name: item.name, league: { ...item.league } });
    if (out.length === MAX_FOLLOWED) break;
  }
  return out;
}

/**
 * Saved clubs read back from disk. Handles both the current shape and the
 * single-club shape an earlier version wrote; anything damaged is "nothing
 * saved", never a crash.
 */
export function parseSaved(raw: string | null): Saved {
  const empty: Saved = { clubs: [], skipped: false };
  if (!raw) return empty;
  try {
    const value = JSON.parse(raw) as { clubs?: unknown; club?: unknown; skipped?: unknown };
    const clubs = Array.isArray(value.clubs) ? cleanClubs(value.clubs) : value.club ? cleanClubs([value.club]) : [];
    return { clubs, skipped: value.skipped === true };
  } catch {
    return empty;
  }
}

interface ClubState extends Saved {
  ready: boolean;
  load: () => Promise<void>;
  /** Replaces everything followed: the first is "your club". */
  setClubs: (clubs: readonly Club[]) => void;
  /** Adds a club to those followed, last. False (and nothing changes) when the limit is reached. */
  follow: (club: Club) => boolean;
  unfollow: (id: number) => void;
  /** Makes this followed club "your club". */
  makePrimary: (id: number) => void;
  skip: () => void;
}

const persist = (saved: Saved) => {
  AsyncStorage.setItem(KEY, JSON.stringify(saved)).catch(() => {
    // Not remembering is fine: it holds for this session.
  });
};

export const useClub = create<ClubState>((set, get) => ({
  clubs: [],
  skipped: false,
  ready: false,
  load: async () => {
    let raw: string | null = null;
    try {
      raw = (await AsyncStorage.getItem(KEY)) ?? (await AsyncStorage.getItem(LEGACY_KEY));
    } catch {
      // Nothing readable: start fresh.
    }
    set({ ...parseSaved(raw), ready: true });
  },
  setClubs: (clubs) => {
    const next = { clubs: cleanClubs(clubs), skipped: false };
    set(next);
    persist(next);
  },
  follow: (club) => {
    const { clubs, skipped } = get();
    if (clubs.some((c) => c.id === club.id)) return true;
    if (clubs.length >= MAX_FOLLOWED) return false;
    const next = { clubs: cleanClubs([...clubs, club]), skipped };
    set(next);
    persist(next);
    return true;
  },
  unfollow: (id) => {
    const next = { clubs: get().clubs.filter((c) => c.id !== id), skipped: get().skipped };
    set(next);
    persist(next);
  },
  makePrimary: (id) => {
    const chosen = get().clubs.find((c) => c.id === id);
    if (!chosen) return;
    const next = { clubs: [chosen, ...get().clubs.filter((c) => c.id !== id)], skipped: get().skipped };
    set(next);
    persist(next);
  },
  skip: () => {
    const next = { clubs: get().clubs, skipped: true };
    set(next);
    persist(next);
  },
}));

/** "your club" (the first), or null. */
export const selectPrimary = (s: { clubs: Club[] }): Club | null => s.clubs[0] ?? null;
