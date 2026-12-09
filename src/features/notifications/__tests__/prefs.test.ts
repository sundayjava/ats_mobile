import { DEFAULT_PREFS, MATCH_LENGTH_MS, MAX_FOLLOWED_MATCHES, parsePrefs, subscriptionsFor, useNotifyPrefs, withoutEndedMatches } from '../prefs';

const clubs = [{ id: 42 }, { id: 33 }, { id: 49 }];

describe('which alerts the phone asks for', () => {
  it('asks for every kind of alert for every followed club by default', () => {
    expect(subscriptionsFor(clubs, DEFAULT_PREFS)).toEqual([
      { kind: 'TEAM', targetId: 42, events: ['goals', 'status', 'cards', 'lineups', 'subs', 'yellows'] },
      { kind: 'TEAM', targetId: 33, events: ['goals', 'status', 'cards', 'lineups', 'subs', 'yellows'] },
      { kind: 'TEAM', targetId: 49, events: ['goals', 'status', 'cards', 'lineups', 'subs', 'yellows'] },
    ]);
  });

  it('leaves out a kind that is switched off, for every club', () => {
    const prefs = { ...DEFAULT_PREFS, kinds: { goals: true, status: false, cards: false, lineups: false, subs: false, yellows: false } };
    expect(subscriptionsFor(clubs, prefs).map((s) => s.events)).toEqual([['goals'], ['goals'], ['goals']]);
  });

  it('does not subscribe a muted club at all, but keeps the others', () => {
    const prefs = { ...DEFAULT_PREFS, mutedClubs: [33] };
    expect(subscriptionsFor(clubs, prefs).map((s) => s.targetId)).toEqual([42, 49]);
  });

  it('leaves out line-ups, substitutions or yellow cards when each is switched off', () => {
    const off = (kind: 'lineups' | 'subs' | 'yellows') => ({ ...DEFAULT_PREFS, kinds: { ...DEFAULT_PREFS.kinds, [kind]: false } });
    expect(subscriptionsFor([{ id: 42 }], off('lineups'))[0]!.events).toEqual(['goals', 'status', 'cards', 'subs', 'yellows']);
    expect(subscriptionsFor([{ id: 42 }], off('subs'))[0]!.events).toEqual(['goals', 'status', 'cards', 'lineups', 'yellows']);
    expect(subscriptionsFor([{ id: 42 }], off('yellows'))[0]!.events).toEqual(['goals', 'status', 'cards', 'lineups', 'subs']);
  });

  it('subscribes to nothing when every kind is off, so the phone leaves every topic', () => {
    const prefs = { ...DEFAULT_PREFS, kinds: { goals: false, status: false, cards: false, lineups: false, subs: false, yellows: false } };
    expect(subscriptionsFor(clubs, prefs)).toEqual([]);
  });

  it('adds a match followed on its own, even when its clubs are muted or not followed', () => {
    const prefs = { ...DEFAULT_PREFS, mutedClubs: [42], matches: [1550212] };
    const subs = subscriptionsFor([{ id: 42 }], prefs);
    expect(subs).toEqual([{ kind: 'MATCH', targetId: 1550212, events: ['goals', 'status', 'cards', 'lineups', 'subs', 'yellows'] }]);
  });

  it('is empty for no followed clubs', () => {
    expect(subscriptionsFor([], DEFAULT_PREFS)).toEqual([]);
  });

  it('is what the server accepts: a team, a positive id, and events from its own list', () => {
    for (const s of subscriptionsFor(clubs, DEFAULT_PREFS)) {
      expect(s.kind).toBe('TEAM');
      expect(s.targetId).toBeGreaterThan(0);
      expect(s.events.every((e) => ['goals', 'status', 'cards', 'lineups', 'subs', 'yellows'].includes(e))).toBe(true);
      expect(s.events.length).toBeGreaterThan(0);
    }
  });
});

describe('reading saved settings back', () => {
  it('reads good ones', () => {
    const saved = { kinds: { goals: false, status: true, cards: true, lineups: true, subs: false, yellows: false }, mutedClubs: [33, 49], matches: [1550212], matchEnds: { '1550212': 1_800_000_000_000 }, breakingNews: false };
    expect(parsePrefs(JSON.stringify(saved))).toEqual(saved);
  });

  it('has breaking news on, for settings saved before it existed and for a new phone', () => {
    expect(DEFAULT_PREFS.breakingNews).toBe(true);
    const old = { kinds: { goals: true, status: true, cards: true, lineups: false, subs: false, yellows: false }, mutedClubs: [], matches: [] };
    expect(parsePrefs(JSON.stringify(old)).breakingNews).toBe(true);
    expect(parsePrefs(JSON.stringify({ ...old, breakingNews: 'no' })).breakingNews).toBe(true);
  });

  it('falls back to the defaults for nothing, rubbish or damage, field by field', () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('not json')).toEqual(DEFAULT_PREFS);
    expect(parsePrefs('{"kinds":{"goals":"yes"},"mutedClubs":"x"}')).toEqual(DEFAULT_PREFS);
    // One good field survives a bad neighbour.
    expect(parsePrefs('{"kinds":{"goals":false,"status":7},"mutedClubs":[1,-2,"a",1]}')).toEqual({
      kinds: { goals: false, status: true, cards: true, lineups: true, subs: true, yellows: true },
      mutedClubs: [1],
      matches: [],
      matchEnds: {},
      breakingNews: true,
    });
  });
});

describe('changing settings', () => {
  beforeEach(() => useNotifyPrefs.setState({ ...DEFAULT_PREFS, ready: true }));

  it('switches a kind off and on', () => {
    useNotifyPrefs.getState().setKind('cards', false);
    expect(useNotifyPrefs.getState().kinds).toEqual({ goals: true, status: true, cards: false, lineups: true, subs: true, yellows: true });
    useNotifyPrefs.getState().setKind('cards', true);
    expect(useNotifyPrefs.getState().kinds.cards).toBe(true);
  });

  it('follows and unfollows a single match, with a limit', () => {
    expect(useNotifyPrefs.getState().setMatch(10, true)).toBe(true);
    expect(useNotifyPrefs.getState().setMatch(10, true)).toBe(true);
    expect(useNotifyPrefs.getState().matches).toEqual([10]);
    useNotifyPrefs.getState().setMatch(10, false);
    expect(useNotifyPrefs.getState().matches).toEqual([]);
    for (let i = 1; i <= MAX_FOLLOWED_MATCHES; i++) useNotifyPrefs.getState().setMatch(i, true);
    expect(useNotifyPrefs.getState().setMatch(999, true)).toBe(false);
    expect(useNotifyPrefs.getState().matches).toHaveLength(MAX_FOLLOWED_MATCHES);
    // Unfollowing one makes room.
    useNotifyPrefs.getState().setMatch(1, false);
    expect(useNotifyPrefs.getState().setMatch(999, true)).toBe(true);
  });

  it('mutes and unmutes a club, once each', () => {
    useNotifyPrefs.getState().setMuted(42, true);
    useNotifyPrefs.getState().setMuted(42, true);
    expect(useNotifyPrefs.getState().mutedClubs).toEqual([42]);
    useNotifyPrefs.getState().setMuted(42, false);
    expect(useNotifyPrefs.getState().mutedClubs).toEqual([]);
  });
});

describe('matches that are over switch their alerts off by themselves', () => {
  const NOW = 1_800_000_000_000;
  const base = { ...DEFAULT_PREFS, matches: [1, 2, 3], matchEnds: { '1': NOW - 1, '2': NOW + 1000, '3': NOW } };

  it('drops the matches whose end time has passed, and keeps the rest', () => {
    const after = withoutEndedMatches(base, NOW);
    expect(after.matches).toEqual([2]);
    expect(after.matchEnds).toEqual({ '2': NOW + 1000 });
  });

  it('returns the same object when nothing is over', () => {
    const live = { ...DEFAULT_PREFS, matches: [2], matchEnds: { '2': NOW + 1000 } };
    expect(withoutEndedMatches(live, NOW)).toBe(live);
  });

  it('gives a match followed before end times were kept one a few days ahead, and keeps it for now', () => {
    const old = { ...DEFAULT_PREFS, matches: [9], matchEnds: {} };
    const after = withoutEndedMatches(old, NOW);
    expect(after.matches).toEqual([9]);
    expect(after.matchEnds['9']).toBeGreaterThan(NOW);
    expect(withoutEndedMatches(after, NOW + 4 * 24 * 60 * 60 * 1000).matches).toEqual([]);
  });

  it('frees the place a finished match held', () => {
    const full = { ...DEFAULT_PREFS, matches: Array.from({ length: MAX_FOLLOWED_MATCHES }, (_, i) => i + 1), matchEnds: Object.fromEntries(Array.from({ length: MAX_FOLLOWED_MATCHES }, (_, i) => [String(i + 1), NOW - 1])) };
    expect(withoutEndedMatches(full, NOW).matches).toEqual([]);
  });

  it('sets the end from the kick-off when a match is followed, and forgets it when unfollowed', () => {
    useNotifyPrefs.setState({ ...DEFAULT_PREFS, ready: true });
    useNotifyPrefs.getState().setMatch(77, true, NOW);
    expect(useNotifyPrefs.getState().matchEnds['77']).toBe(NOW + MATCH_LENGTH_MS);
    useNotifyPrefs.getState().setMatch(77, false);
    expect(useNotifyPrefs.getState().matchEnds['77']).toBeUndefined();
  });

  it('expireMatches removes a followed match once it is over', () => {
    useNotifyPrefs.setState({ ...DEFAULT_PREFS, ready: true, matches: [5], matchEnds: { '5': Date.now() - 1 } });
    useNotifyPrefs.getState().expireMatches();
    expect(useNotifyPrefs.getState().matches).toEqual([]);
  });
});
