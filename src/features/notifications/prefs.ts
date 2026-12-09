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
  /** When each followed match is over (epoch ms, by match id): its alerts then switch themselves off. */
  matchEnds: Record<string, number>;
  /** Breaking-news alerts for everyone, whatever clubs they follow. On until switched off. */
  breakingNews: boolean;
}

/** Matches followed one by one are for "tell me about THIS game": a handful, not a collection. */
export const MAX_FOLLOWED_MATCHES = 20;

/** A match is counted as over this long after kick-off (90 minutes, the break, extra time, and a margin for penalties). */
export const MATCH_LENGTH_MS = 4 * 60 * 60 * 1000;

/** Followed without a known kick-off (the page had not loaded): kept this long, then dropped. */
const UNKNOWN_KICKOFF_MS = 12 * 60 * 60 * 1000;

/** Matches followed before end times were kept have none: they are kept this long from first being seen, then dropped. */
const LEGACY_GRACE_MS = 3 * 24 * 60 * 60 * 1000;

export const DEFAULT_PREFS: Prefs = {
  // Everything is on until the person turns it off. They choose which clubs and matches, and can switch any kind off.
  kinds: { goals: true, status: true, cards: true, lineups: true, subs: true, yellows: true },
  mutedClubs: [],
  matches: [],
  matchEnds: {},
  breakingNews: true,
};

const KEY = 'ats.notify-prefs.v1';

/** Saved settings read back from disk: anything damaged falls back to the defaults, per field. */
export function parsePrefs(raw: string | null): Prefs {
  if (!raw) return DEFAULT_PREFS;
  try {
    const value = JSON.parse(raw) as { kinds?: Record<string, unknown>; mutedClubs?: unknown; matches?: unknown; matchEnds?: unknown; breakingNews?: unknown };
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
    const kept = [...new Set(matches)].slice(-MAX_FOLLOWED_MATCHES);
    const matchEnds: Record<string, number> = {};
    if (value.matchEnds && typeof value.matchEnds === 'object') {
      for (const id of kept) {
        const end = (value.matchEnds as Record<string, unknown>)[String(id)];
        if (typeof end === 'number' && Number.isFinite(end)) matchEnds[String(id)] = end;
      }
    }
    return {
      kinds,
      mutedClubs: [...new Set(muted)],
      matches: kept,
      matchEnds,
      breakingNews: typeof value.breakingNews === 'boolean' ? value.breakingNews : true,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

/**
 * The prefs with every followed match that is over taken out, so its alerts stop by themselves and it no longer
 * uses one of the limited places. A match with no end time (followed before they were kept) gets one, a few days
 * ahead, so it too goes in the end. Returns the same object when nothing changed.
 */
export function withoutEndedMatches(prefs: Prefs, now: number): Prefs {
  let changed = false;
  const matchEnds: Record<string, number> = {};
  const matches: number[] = [];

  for (const id of prefs.matches) {
    const known = prefs.matchEnds[String(id)];
    const end = known ?? now + LEGACY_GRACE_MS;
    if (known === undefined) changed = true;
    if (end <= now) {
      changed = true;
      continue;
    }
    matches.push(id);
    matchEnds[String(id)] = end;
  }

  if (Object.keys(prefs.matchEnds).length !== matches.length) changed = true;

  return changed ? { ...prefs, matches, matchEnds } : prefs;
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
  /** Follows (or stops following) one match; `kickoff` (epoch ms) says when its alerts end. False if the limit stops it. */
  setMatch: (matchId: number, followed: boolean, kickoff?: number) => boolean;
  /** Drops the followed matches that are over. */
  expireMatches: () => void;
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
    const saved = parsePrefs(raw);
    const current = withoutEndedMatches(saved, Date.now());
    set({ ...current, ready: true });
    if (current !== saved) persist(current);
  },
  expireMatches: () => {
    const { kinds, mutedClubs, matches, matchEnds, breakingNews } = get();
    const current = withoutEndedMatches({ kinds, mutedClubs, matches, matchEnds, breakingNews }, Date.now());
    if (current.matches.length === matches.length && current.matchEnds === matchEnds) return;
    set(current);
    persist(current);
  },
  setKind: (kind, on) => {
    const next = { kinds: { ...get().kinds, [kind]: on }, mutedClubs: get().mutedClubs, matches: get().matches, matchEnds: get().matchEnds, breakingNews: get().breakingNews };
    set(next);
    persist(next);
  },
  setMuted: (clubId, muted) => {
    const rest = get().mutedClubs.filter((id) => id !== clubId);
    const next = { kinds: get().kinds, mutedClubs: muted ? [...rest, clubId] : rest, matches: get().matches, matchEnds: get().matchEnds, breakingNews: get().breakingNews };
    set(next);
    persist(next);
  },
  setMatch: (matchId, followed, kickoff) => {
    const rest = get().matches.filter((id) => id !== matchId);
    if (followed && rest.length >= MAX_FOLLOWED_MATCHES) return false;
    const { [String(matchId)]: _dropped, ...otherEnds } = get().matchEnds;
    const end = kickoff !== undefined && Number.isFinite(kickoff) ? kickoff + MATCH_LENGTH_MS : Date.now() + UNKNOWN_KICKOFF_MS;
    const next = {
      kinds: get().kinds,
      mutedClubs: get().mutedClubs,
      matches: followed ? [...rest, matchId] : rest,
      matchEnds: followed ? { ...otherEnds, [String(matchId)]: end } : otherEnds,
      breakingNews: get().breakingNews,
    };
    set(next);
    persist(next);
    return true;
  },
  setBreakingNews: (on) => {
    const { kinds, mutedClubs, matches, matchEnds } = get();
    set({ breakingNews: on });
    persist({ kinds, mutedClubs, matches, matchEnds, breakingNews: on });
  },
}));
