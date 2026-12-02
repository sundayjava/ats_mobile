import type { Meeting } from '@/features/match/types';

/** Round names in the order they were played (by their earliest match), or latest first. */
export function roundsOf(matches: readonly Meeting[], order: 'soonest-first' | 'latest-first'): string[] {
  const first = new Map<string, number>();
  for (const m of matches) {
    const time = Date.parse(m.date);
    const seen = first.get(m.league.round ?? '');
    if (seen === undefined || time < seen) first.set(m.league.round ?? '', time);
  }
  const rounds = [...first].sort((a, b) => a[1] - b[1]).map(([name]) => name);
  return order === 'soonest-first' ? rounds : rounds.reverse();
}

/** "Regular Season - 12" reads as "Matchday 12"; knockout names are kept. */
export function roundLabel(round: string): string {
  if (!round) return 'Matches';
  const m = /^(?:Regular Season|League Stage|Group Stage|Group [A-Z]) - (\d+)$/i.exec(round);
  return m ? `Matchday ${m[1]}` : round;
}

export const matchesInRound = (matches: readonly Meeting[], round: string) =>
  matches.filter((m) => (m.league.round ?? '') === round).sort((a, b) => Date.parse(a.date) - Date.parse(b.date) || a.id - b.id);

export const TEAM_METRICS = {
  goalsFor: { best: 'most' },
  goalsAgainst: { best: 'fewest' },
  goalDiff: { best: 'most' },
  win: { best: 'most' },
  draw: { best: 'most' },
  lose: { best: 'fewest' },
  points: { best: 'most' },
} as const;
export type TeamMetric = keyof typeof TEAM_METRICS;

/** Every team in the competition ranked by one measure, best first; ties stay in table order. */
export function rankTeams<R extends { rank: number } & Record<TeamMetric, number>>(groups: readonly { rows: readonly R[] }[], metric: TeamMetric): R[] {
  const sign = TEAM_METRICS[metric].best === 'most' ? -1 : 1;
  return groups
    .flatMap((g) => g.rows)
    .map((row, index) => ({ row, index }))
    .sort((a, b) => sign * (a.row[metric] - b.row[metric]) || a.row.rank - b.row.rank || a.index - b.index)
    .map(({ row }) => row);
}
