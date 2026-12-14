import { buildClubRows, buildFollowingRows, buildLiveRows, type MatchListRow, type RowLabels } from '../rows';
import type { TeamFixtures } from '../teamFixtures';
import type { Fixture } from '../types';

const fx = (id: number, over: Partial<Fixture> = {}): Fixture => ({
  id,
  date: `2026-11-30T${String(10 + (id % 12)).padStart(2, '0')}:00:00+00:00`,
  status: { short: 'NS', elapsed: null, extra: null },
  league: { id: 39, name: 'Premier League', country: 'England' },
  home: { id: 100 + id, name: `H${id}` },
  away: { id: 200 + id, name: `A${id}` },
  goals: { home: null, away: null },
  ...over,
});

const labels: RowLabels = { formatDay: (iso) => iso.slice(0, 10) };
const NONE = new Set<number>();
const live = { short: '2H', elapsed: 70, extra: null };

const titles = (rows: MatchListRow[]) => rows.filter((r) => r.type === 'header').map((r) => (r as { title: string }).title);
const ids = (rows: MatchListRow[]) => rows.filter((r) => r.type === 'match').map((r) => (r as { fixture: Fixture }).fixture.id);

describe('Live: a match keeps its row when it finishes', () => {
  it('has the same key in the live run and under its competition, so it is moved and not drawn again', () => {
    const keyOf = (rows: MatchListRow[], id: number) => rows.find((r) => r.type === 'match' && r.fixture.id === id)?.key;
    const inPlay = buildLiveRows([fx(7, { status: live }), fx(8)], NONE, labels, false);
    const finished = buildLiveRows([fx(7, { status: { short: 'FT', elapsed: 90, extra: null } }), fx(8)], NONE, labels, false);
    expect(keyOf(inPlay, 7)).toBe(keyOf(finished, 7));
    expect(new Set(inPlay.map((r) => r.key)).size).toBe(inPlay.length);
  });
});

describe('Live: the day, live first', () => {
  it('has a heading before each group and a row per match', () => {
    const rows = buildLiveRows([fx(1), fx(2, { league: { id: 140, name: 'La Liga', country: 'Spain' } })], NONE, labels, false);
    expect(rows.map((r) => r.type)).toEqual(['header', 'match', 'header', 'match']);
  });

  it('lists every match in play first, in one run with no league heading, wherever it is from', () => {
    const mine = fx(1, { home: { id: 42, name: 'Arsenal' } });
    const inPlay = fx(2, { status: live });
    const brazil = fx(4, { league: { id: 71, name: 'Serie A', country: 'Brazil' }, status: live });
    const rows = buildLiveRows([fx(3), mine, inPlay, brazil], new Set([42]), labels, false);
    expect(rows.slice(0, 2).map((r) => r.type)).toEqual(['match', 'match']);
    expect(ids(rows)).toEqual([2, 4, 1, 3]);
    expect(titles(rows)).toEqual(['Premier League']);
    const marked = rows.filter((r) => r.type === 'match' && r.highlight).map((r) => (r as { fixture: Fixture }).fixture.id);
    expect(marked).toEqual([1]);
  });

  it('puts live matches of featured competitions first in the live run, the others by ranking', () => {
    const brazil = fx(1, { league: { id: 71, name: 'Serie A', country: 'Brazil' }, status: live });
    const japan = fx(2, { league: { id: 98, name: 'J1 League', country: 'Japan' }, status: live });
    const liga = fx(3, { league: { id: 140, name: 'La Liga', country: 'Spain' }, status: live });
    const pl = fx(4, { status: live });
    expect(ids(buildLiveRows([japan, brazil, liga, pl], NONE, labels, false))).toEqual([4, 3, 1, 2]);
  });

  it('then the featured competitions, then every other one by ranking', () => {
    const other = fx(1, { league: { id: 71, name: 'Serie A', country: 'Brazil' } });
    const liga = fx(2, { league: { id: 140, name: 'La Liga', country: 'Spain' } });
    const rows = buildLiveRows([other, liga, fx(3)], NONE, labels, false);
    expect(titles(rows)).toEqual(['Premier League', 'La Liga', 'Serie A']);
  });

  it('does not list a live match again under its competition', () => {
    const rows = buildLiveRows([fx(1), fx(2, { status: live })], NONE, labels, false);
    expect(ids(rows)).toEqual([2, 1]);
    expect(titles(rows)).toEqual(['Premier League']);
  });

  it('inserts ads only between matches, none in a short day, and never as the first or last row', () => {
    expect(buildLiveRows(Array.from({ length: 5 }, (_, i) => fx(i + 1)), NONE, labels).some((r) => r.type === 'ad')).toBe(false);

    const rows = buildLiveRows(Array.from({ length: 30 }, (_, i) => fx(i + 1)), NONE, labels);
    expect(rows.some((r) => r.type === 'ad')).toBe(true);
    expect(rows[0]!.type).toBe('header');
    expect(rows[rows.length - 1]!.type).toBe('match');
    rows.forEach((row, i) => {
      if (row.type === 'ad') expect(rows[i - 1]!.type).toBe('match');
    });
  });

  it('gives every row a unique key', () => {
    const rows = buildLiveRows(Array.from({ length: 40 }, (_, i) => fx(i + 1)), NONE, labels);
    expect(new Set(rows.map((r) => r.key)).size).toBe(rows.length);
  });

  it('puts ads between matches, with a match before and after each', () => {
    const rows = buildLiveRows(Array.from({ length: 12 }, (_, i) => fx(i + 1)), NONE, labels);
    rows.forEach((row, i) => {
      if (row.type === 'ad') {
        expect(rows[i - 1]?.type).toBe('match');
        expect(rows[i + 1]?.type).toBe('match');
      }
    });
    expect(rows.some((r) => r.type === 'ad')).toBe(true);
  });

  it('is empty for no matches', () => {
    expect(buildLiveRows([], NONE, labels)).toEqual([]);
  });
});

describe('Your club: now, next, then recent', () => {
  const team: TeamFixtures = {
    live: [fx(1, { status: live })],
    upcoming: [fx(2, { date: '2026-12-05T15:00:00+00:00' }), fx(3, { date: '2026-12-05T18:00:00+00:00' }), fx(4, { date: '2026-12-09T15:00:00+00:00' })],
    recent: [fx(5, { status: { short: 'FT', elapsed: 90, extra: null } })],
  };

  it('lists what is in play, then the coming matches under their day, then the last results; no live, recent or club heading and no marks', () => {
    const rows = buildClubRows(team, labels);
    expect(titles(rows)).toEqual(['2026-12-05', '2026-12-09', '2026-11-30']);
    expect(ids(rows)).toEqual([1, 2, 3, 4, 5]);
    expect(rows.every((r) => r.type !== 'match' || !r.highlight)).toBe(true);
  });

  it('has no ads, and is empty for a club with nothing', () => {
    expect(buildClubRows({ live: [], upcoming: [], recent: [] }, labels)).toEqual([]);
    const many: TeamFixtures = { live: [], upcoming: Array.from({ length: 20 }, (_, i) => fx(i + 1, { date: `2026-12-${String(i + 1).padStart(2, '0')}T15:00:00+00:00` })), recent: [] };
    expect(buildClubRows(many, labels).some((r) => r.type === 'ad')).toBe(false);
  });
});

describe('Following: the day, then what is ahead, then the day anyway', () => {
  const arsenal = 42;
  const chelsea = 49;
  const followed = new Set([arsenal, chelsea]);

  it('lists every followed club\'s match that day, in play first, with no headings and no marks', () => {
    const day = [fx(1), fx(2, { home: { id: arsenal, name: 'Arsenal' }, status: live }), fx(3, { away: { id: chelsea, name: 'Chelsea' } })];
    const { rows, kind } = buildFollowingRows(day, followed, [], labels, false);
    expect(kind).toBe('day');
    expect(titles(rows)).toEqual([]);
    expect(ids(rows)).toEqual([2, 3]);
    expect(rows.every((r) => r.type !== 'match' || !r.highlight)).toBe(true);
  });

  it('when none plays that day, shows each club\'s next match by day, once if two clubs meet', () => {
    const meet = fx(10, { home: { id: arsenal, name: 'Arsenal' }, away: { id: chelsea, name: 'Chelsea' }, date: '2026-12-06T15:00:00+00:00' });
    const later = fx(11, { home: { id: 7, name: 'X' }, away: { id: chelsea, name: 'Chelsea' }, date: '2026-12-08T15:00:00+00:00' });
    const { rows, kind } = buildFollowingRows([fx(1)], followed, [meet, meet, later], labels, false);
    expect(kind).toBe('ahead');
    expect(titles(rows)).toEqual(['2026-12-06', '2026-12-08']);
    expect(ids(rows)).toEqual([10, 11]);
  });

  it('falls back to the day\'s matches when nothing ahead is known, so it is never empty', () => {
    const { rows, kind } = buildFollowingRows([fx(1), fx(2)], followed, [], labels, false);
    expect(kind).toBe('fallback');
    expect(ids(rows)).toEqual([1, 2]);
  });

  it('is empty on a day with no matches at all and nothing ahead', () => {
    expect(buildFollowingRows([], followed, [], labels).rows).toEqual([]);
  });
});
