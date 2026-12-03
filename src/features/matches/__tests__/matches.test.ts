import { addDays, dayKey, dayStrip, parseDay } from '../days';
import { groupFixtures } from '../group';
import { statusLabel } from '../status';
import { type Fixture } from '../types';

const fx = (id: number, short: string, over: Partial<Fixture> = {}): Fixture => ({
  id,
  date: '2026-11-30T20:00:00+00:00',
  status: { short, elapsed: null, extra: null },
  league: { id: 39, name: 'Premier League', country: 'England' },
  home: { id: 1, name: 'Home' },
  away: { id: 2, name: 'Away' },
  goals: { home: null, away: null },
  ...over,
});

const time = () => '20:00';
const NONE = { primary: null, others: [] as number[] };

describe('what the status column says', () => {
  it('shows the minute while a match is played, with stoppage', () => {
    expect(statusLabel(fx(1, '2H', { status: { short: '2H', elapsed: 70, extra: null } }), time)).toEqual({ text: "70'", tone: 'live' });
    expect(statusLabel(fx(1, '1H', { status: { short: '1H', elapsed: 45, extra: 3 } }), time).text).toBe("45+3'");
  });

  it('never shows "null\'" for a stopped clock', () => {
    expect(statusLabel(fx(1, 'HT'), time).text).toBe('HT');
    expect(statusLabel(fx(1, 'BT'), time).text).toBe('Break');
    expect(statusLabel(fx(1, 'P'), time).text).toBe('Pens');
  });

  it('says Live when a running period has no minute yet', () => {
    expect(statusLabel(fx(1, '1H'), time)).toEqual({ text: 'Live', tone: 'live' });
  });

  it('shows the result once over, the kick-off time before, and the code for anything else', () => {
    expect(statusLabel(fx(1, 'FT'), time)).toEqual({ text: 'FT', tone: 'finished' });
    expect(statusLabel(fx(1, 'AET'), time).text).toBe('AET');
    expect(statusLabel(fx(1, 'NS'), time)).toEqual({ text: '20:00', tone: 'upcoming' });
    expect(statusLabel(fx(1, 'TBD'), time).text).toBe('TBD');
    expect(statusLabel(fx(1, 'PST'), time)).toEqual({ text: 'PST', tone: 'upcoming' });
  });
});

describe('how the day is listed', () => {
  const mine = fx(1, 'NS', { home: { id: 42, name: 'Arsenal' }, away: { id: 9, name: 'X' }, league: { id: 39, name: 'Premier League', country: 'England' } });
  const live = fx(2, '2H', { league: { id: 140, name: 'La Liga', country: 'Spain' } });
  const pl = fx(3, 'NS', { date: '2026-11-30T15:00:00+00:00' });
  const obscure = fx(4, 'NS', { league: { id: 999, name: 'Zed League', country: 'Zedland' } });
  const cl = fx(5, 'NS', { league: { id: 2, name: 'Champions League', country: 'Europe' } });

  it('puts the followed club first, then live matches, then leagues in a sensible order', () => {
    const { mine: m, live: l, leagues } = groupFixtures([obscure, pl, live, mine, cl], { primary: 42, others: [] });
    expect(m.map((f) => f.id)).toEqual([1]);
    expect(l.map((f) => f.id)).toEqual([2]);
    expect(leagues.map((g) => g.league.id)).toEqual([2, 39, 999]);
    // The followed club's match isn't listed twice.
    expect(leagues.flatMap((g) => g.fixtures).some((f) => f.id === 1)).toBe(false);
  });

  it('orders a competition\'s matches by kick-off', () => {
    const early = fx(10, 'NS', { date: '2026-11-30T12:00:00+00:00' });
    const late = fx(11, 'NS', { date: '2026-11-30T21:00:00+00:00' });
    const { leagues } = groupFixtures([late, early], NONE);
    expect(leagues[0]!.fixtures.map((f) => f.id)).toEqual([10, 11]);
  });

  it('lists the other followed clubs\' matches after your club\'s, and each match once', () => {
    const second = fx(20, 'NS', { home: { id: 77, name: 'Second' }, away: { id: 78, name: 'Other' } });
    const both = fx(21, 'NS', { home: { id: 42, name: 'Arsenal' }, away: { id: 77, name: 'Second' } });
    const g = groupFixtures([second, both, pl], { primary: 42, others: [77] });
    expect(g.mine.map((f) => f.id)).toEqual([21]);
    expect(g.following.map((f) => f.id)).toEqual([20]);
    expect(g.leagues.flatMap((l) => l.fixtures).map((f) => f.id)).toEqual([3]);
  });

  it('has nothing pinned when no club is followed', () => {
    expect(groupFixtures([mine], NONE).mine).toEqual([]);
  });
});

describe('days', () => {
  it('writes a local date as YYYY-MM-DD', () => {
    expect(dayKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
  });

  it('moves across months and years', () => {
    expect(dayKey(addDays(new Date(2026, 11, 31), 1))).toBe('2027-01-01');
    expect(dayKey(addDays(new Date(2026, 2, 1), -1))).toBe('2026-02-28');
  });

  it('builds a strip of seven centred on the day', () => {
    const strip = dayStrip(new Date(2026, 10, 30));
    expect(strip).toHaveLength(7);
    expect(strip[3]).toBe('2026-11-30');
    expect(strip[0]).toBe('2026-11-27');
    expect(strip[6]).toBe('2026-12-03');
  });

  it('reads a day back as that local date', () => {
    expect(dayKey(parseDay('2026-11-30'))).toBe('2026-11-30');
  });
});

describe('the live clock sweep', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { isClockRunning } = require('../status');
  it('runs only while the match clock moves', () => {
    for (const s of ['1H', '2H', 'ET', 'LIVE']) expect(isClockRunning(s)).toBe(true);
  });
  it('is absent at half time, in a break, a shootout, and when not live', () => {
    for (const s of ['HT', 'BT', 'P', 'NS', 'FT', 'PST', 'SUSP']) expect(isClockRunning(s)).toBe(false);
  });
});
