import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

import type { Club } from '@/features/club/store';

/**
 * What the person wants to be told about.
 *
 * The server holds no separate "preferences": a phone's alerts ARE its
 * subscriptions (which clubs, and which kinds of event for each), so changing a
 * setting here simply changes what the phone asks to be subscribed to. That is
 * also why a muted club or a switched-off kind costs the server nothing: the
 * phone leaves those topics and is never sent the message at all.
 */
export type AlertKind = 'goals' | 'status' | 'cards' | 'lineups' | 'subs' | 'yellows';

/** In the order they are listed on screen. */
export const ALERT_KINDS: readonly AlertKind[] = ['goals', 'status', 'cards', 'lineups', 'subs', 'yellows'];

export interface Prefs {
  kinds: Record<AlertKind, boolean>;
  /** Clubs followed but silenced: still listed on Matches, no alerts. */
  mutedClubs: number[];
  /** Single matches followed with the bell on the match screen: alerts for that game only. */
  matches: number[];
  /** Breaking-news alerts for everyone, whatever clubs they follow. On until switched off. */
  breakingNews: boolean;
}

/** Matches followed one by one are for "tell me about THIS game": a handful, not a collection. */
export const MAX_FOLLOWED_MATCHES = 20;

export const DEFAULT_PREFS: Prefs = {
  // Line-ups, substitutions and yellow cards are opt-in: they are frequent (up to ten substitutions and several yellows in a match), and not everyone wants them.
  kinds: { goals: true, status: true, cards: true, lineups: false, subs: false, yellows: false },
  mutedClubs: [],
  matches: [],
  breakingNews: true,
};

const KEY = 'ats.notify-prefs.v1';

/** Saved settings read back from disk: anything damaged falls back to the defaults, per field. */
export function parsePrefs(raw: string | null): Prefs {
  if (!raw) return DEFAULT_PREFS;
  try {
    const value = JSON.parse(raw) as { kinds?: Record<string, unknown>; mutedClubs?: unknown; matches?: unknown; breakingNews?: unknown };
    const kinds = { ...DEFAULT_PREFS.kinds };
    for (const kind of ALERT_KINDS) {
      if (typeof value.kinds?.[kind] === 'boolean') kinds[kind] = value.kinds[kind] as boolean;
    }
    const muted = Array.isArray(value.mutedClubs)
      ? value.mutedClubs.filter((id): id is number => Number.isSafeInteger(id) && id > 0)
      : [];
    const matches = Array.isArray(value.matches)
      ? value.matches.filter((id): id is number => Number.isSafeInteger(id) && id > 0)
      : [];
    return {
      kinds,
      mutedClubs: [...new Set(muted)],
      matches: [...new Set(matches)].slice(-MAX_FOLLOWED_MATCHES),
      breakingNews: typeof value.breakingNews === 'boolean' ? value.breakingNews : true,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export interface WantedSubscription {
  kind: 'TEAM' | 'MATCH';
  targetId: number;
  events: AlertKind[];
}

/**
 * The subscriptions the phone should hold: each followed club that isn't muted,
 * with the kinds of alert that are switched on. A club with nothing switched on,
 * or one that is muted, is not subscribed at all.
 */
export function subscriptionsFor(clubs: readonly Pick<Club, 'id'>[], prefs: Prefs): WantedSubscription[] {
  const events = ALERT_KINDS.filter((kind) => prefs.kinds[kind]);
  if (events.length === 0) return [];
  const teams = clubs
    .filter((club) => !prefs.mutedClubs.includes(club.id))
    .map((club) => ({ kind: 'TEAM' as const, targetId: club.id, events: [...events] }));
  // A match followed on its own is wanted whatever its clubs' settings are: that is the point of following it.
  const matches = prefs.matches.map((id) => ({ kind: 'MATCH' as const, targetId: id, events: [...events] }));
  return [...teams, ...matches];
}

interface PrefsState extends Prefs {
  ready: boolean;
  load: () => Promise<void>;
  setKind: (kind: AlertKind, on: boolean) => void;
  setMuted: (clubId: number, muted: boolean) => void;
  /** Follows (or stops following) one match. False if the limit stops it. */
  setMatch: (matchId: number, followed: boolean) => boolean;
  setBreakingNews: (on: boolean) => void;
}

const persist = (prefs: Prefs) => {
  AsyncStorage.setItem(KEY, JSON.stringify(prefs)).catch(() => {
    // Not remembering is fine: it holds for this session.
  });
};

export const useNotifyPrefs = create<PrefsState>((set, get) => ({
  ...DEFAULT_PREFS,
  ready: false,
  load: async () => {
    let raw: string | null = null;
    try {
      raw = await AsyncStorage.getItem(KEY);
    } catch {
      // Nothing readable: the defaults.
    }
    set({ ...parsePrefs(raw), ready: true });
  },
  setKind: (kind, on) => {
    const next = { kinds: { ...get().kinds, [kind]: on }, mutedClubs: get().mutedClubs, matches: get().matches, breakingNews: get().breakingNews };
    set(next);
    persist(next);
  },
  setMuted: (clubId, muted) => {
    const rest = get().mutedClubs.filter((id) => id !== clubId);
    const next = { kinds: get().kinds, mutedClubs: muted ? [...rest, clubId] : rest, matches: get().matches, breakingNews: get().breakingNews };
    set(next);
    persist(next);
  },
  setMatch: (matchId, followed) => {
    const rest = get().matches.filter((id) => id !== matchId);
    if (followed && rest.length >= MAX_FOLLOWED_MATCHES) return false;
    const next = { kinds: get().kinds, mutedClubs: get().mutedClubs, matches: followed ? [...rest, matchId] : rest, breakingNews: get().breakingNews };
    set(next);
    persist(next);
    return true;
  },
  setBreakingNews: (on) => {
    const { kinds, mutedClubs, matches } = get();
    set({ breakingNews: on });
    persist({ kinds, mutedClubs, matches, breakingNews: on });
  },
}));
