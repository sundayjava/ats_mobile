import { buildMatchRows } from '../rows';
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

const labels = { yourClub: 'Your club', following: 'Following', liveNow: 'Live now' };
const NONE = { primary: null, others: [] as number[] };

describe('the day as one list of rows', () => {
  it('has a heading before each group and a row per match', () => {
    const rows = buildMatchRows([fx(1), fx(2, { league: { id: 140, name: 'La Liga', country: 'Spain' } })], NONE, labels, false);
    expect(rows.map((r) => r.type)).toEqual(['header', 'match', 'header', 'match']);
  });

  it('lists the followed club first, marked, then live, then the rest', () => {
    const mine = fx(1, { home: { id: 42, name: 'Arsenal' } });
    const live = fx(2, { status: { short: '2H', elapsed: 70, extra: null } });
    const rows = buildMatchRows([fx(3), live, mine], { primary: 42, others: [] }, labels, false);
    const titles = rows.filter((r) => r.type === 'header').map((r) => (r as { title: string }).title);
    expect(titles).toEqual(['Your club', 'Live now', 'Premier League']);
    const first = rows.find((r) => r.type === 'match') as { highlight: boolean };
    expect(first.highlight).toBe(true);
  });

  it('inserts ads only between matches, none in a short day, and never as the first or last row', () => {
    expect(buildMatchRows(Array.from({ length: 7 }, (_, i) => fx(i + 1)), NONE, labels).some((r) => r.type === 'ad')).toBe(false);

    const rows = buildMatchRows(Array.from({ length: 30 }, (_, i) => fx(i + 1)), NONE, labels);
    expect(rows.some((r) => r.type === 'ad')).toBe(true);
    expect(rows[0]!.type).toBe('header');
    expect(rows[rows.length - 1]!.type).toBe('match');
    // An ad always sits right after a match, never after a heading.
    rows.forEach((row, i) => {
      if (row.type === 'ad') expect(rows[i - 1]!.type).toBe('match');
    });
  });

  it('gives every row a unique key', () => {
    const rows = buildMatchRows(Array.from({ length: 40 }, (_, i) => fx(i + 1)), NONE, labels);
    expect(new Set(rows.map((r) => r.key)).size).toBe(rows.length);
  });

  it('draws a line under a match only when another match follows it', () => {
    const rows = buildMatchRows(
      [fx(1), fx(2), fx(3, { league: { id: 140, name: 'La Liga', country: 'Spain' } })],
      NONE,
      labels,
      false,
    );
    const lines = rows.filter((r) => r.type === 'match').map((r) => (r as { divider: boolean }).divider);
    // PL: match 1 (followed by match 2: line), match 2 (followed by a heading: none); La Liga: match 3 (last: none).
    expect(lines).toEqual([true, false, false]);
  });

  it('takes the line away where an ad now sits between two matches', () => {
    const rows = buildMatchRows(Array.from({ length: 12 }, (_, i) => fx(i + 1)), NONE, labels);
    rows.forEach((row, i) => {
      if (row.type === 'match') expect(row.divider).toBe(rows[i + 1]?.type === 'match');
    });
    expect(rows.some((r) => r.type === 'ad')).toBe(true);
  });

  it('is empty for no matches', () => {
    expect(buildMatchRows([], NONE, labels)).toEqual([]);
  });
});
