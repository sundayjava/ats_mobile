import type { Meeting } from '@/features/match/types';

import { matchesInRound, rankTeams, roundLabel, roundsOf } from '../rounds';

const m = (id: number, date: string, round: string): Meeting => ({
  id, date, status: 'NS', league: { id: 39, name: 'PL', round },
  home: { id: 1, name: 'A', winner: null }, away: { id: 2, name: 'B', winner: null }, goals: { home: null, away: null },
});

describe('league rounds', () => {
  const all = [m(3, '2026-02-01T15:00:00Z', 'Regular Season - 2'), m(1, '2026-01-20T15:00:00Z', 'Regular Season - 1'), m(2, '2026-01-20T12:00:00Z', 'Regular Season - 1')];

  it('orders rounds by their first match', () => {
    expect(roundsOf(all, 'soonest-first')).toEqual(['Regular Season - 1', 'Regular Season - 2']);
    expect(roundsOf(all, 'latest-first')).toEqual(['Regular Season - 2', 'Regular Season - 1']);
  });

  it('lists a round by kick-off', () => {
    expect(matchesInRound(all, 'Regular Season - 1').map((x) => x.id)).toEqual([2, 1]);
  });

  it('names rounds', () => {
    expect(roundLabel('Regular Season - 12')).toBe('Matchday 12');
    expect(roundLabel('Quarter-finals')).toBe('Quarter-finals');
    expect(roundLabel('')).toBe('Matches');
  });

  it('ranks teams, ties in table order', () => {
    const row = (rank: number, goalsFor: number, goalsAgainst: number) => ({ rank, goalsFor, goalsAgainst, goalDiff: 0, win: 0, draw: 0, lose: 0, points: 0 });
    const groups = [{ rows: [row(1, 10, 5), row(2, 12, 9), row(3, 10, 2)] }];
    expect(rankTeams(groups, 'goalsFor').map((r) => r.rank)).toEqual([2, 1, 3]);
    expect(rankTeams(groups, 'goalsAgainst').map((r) => r.rank)).toEqual([3, 1, 2]);
  });
});
