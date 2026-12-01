import type { Lineup, MatchEvent, TeamStats } from './types';

/**
 * What the match screen shows, worked out from the raw lists. Pure, so every
 * provider oddity is pinned by a test. The same ones the website handles:
 * a missed penalty arrives as a goal, an own goal is filed under the team it
 * benefits, a second yellow is a sending-off, and events arrive unordered.
 */
const detailOf = (e: MatchEvent) => (e.detail ?? '').toLowerCase();

export const isMissedPenalty = (e: MatchEvent) => e.type === 'Goal' && detailOf(e).includes('missed');

/** A goal that counts: not a missed penalty, not a shoot-out kick. */
export const isGoal = (e: MatchEvent) =>
  e.type === 'Goal' && !isMissedPenalty(e) && !(e.comments ?? '').toLowerCase().includes('shootout');

const isOwnGoal = (e: MatchEvent) => detailOf(e).includes('own goal');
const isPenalty = (e: MatchEvent) => detailOf(e).includes('penalty') && !isMissedPenalty(e);

export const isSendingOff = (e: MatchEvent) =>
  e.type === 'Card' && (detailOf(e).includes('red') || detailOf(e).includes('second yellow'));

const minuteValue = (e: MatchEvent) => (e.time.elapsed ?? 0) + (e.time.extra ?? 0) / 100;

export const byMinute = (a: MatchEvent, b: MatchEvent) => minuteValue(a) - minuteValue(b);

/** "23'" or "90+3'". */
export const minuteLabel = (e: MatchEvent) =>
  `${e.time.elapsed ?? ''}${e.time.extra ? `+${e.time.extra}` : ''}'`;

export interface ScorerLine {
  side: 'home' | 'away';
  text: string;
}

/** The goals and sendings-off shown under the scoreline, in match order: "Cole Palmer 23' (P)". */
export function scorerLines(homeId: number, events: readonly MatchEvent[]): ScorerLine[] {
  return [...events]
    .sort(byMinute)
    .flatMap((e): ScorerLine[] => {
      const side = e.team.id === homeId ? 'home' : 'away';
      const name = e.player.name?.trim() || 'Unknown';
      if (isGoal(e)) {
        const suffix = isOwnGoal(e) ? ' (OG)' : isPenalty(e) ? ' (P)' : '';
        return [{ side, text: `${name} ${minuteLabel(e)}${suffix}` }];
      }
      if (isSendingOff(e)) return [{ side, text: `🟥 ${name} ${minuteLabel(e)}` }];
      return [];
    });
}

export type TimelineKind = 'goal' | 'ownGoal' | 'penalty' | 'missedPenalty' | 'yellow' | 'red' | 'sub' | 'var';

export interface TimelineItem {
  key: string;
  side: 'home' | 'away';
  minute: string;
  kind: TimelineKind;
  /** The player the event is about; for a substitution, the one coming ON. */
  player: string;
  /** The assist; for a substitution, the one going OFF. */
  other: string | null;
}

function kindOf(e: MatchEvent): TimelineKind | null {
  if (e.type === 'Goal') {
    if (isMissedPenalty(e)) return 'missedPenalty';
    if (isOwnGoal(e)) return 'ownGoal';
    if (isPenalty(e)) return 'penalty';
    return 'goal';
  }
  if (e.type === 'Card') return isSendingOff(e) ? 'red' : 'yellow';
  if (e.type === 'subst') return 'sub';
  if (e.type === 'Var') return 'var';
  return null;
}

/** Every event worth listing, in match order. A substitution's "player" is the one going OFF in the data: here it is read the right way round. */
export function timeline(homeId: number, events: readonly MatchEvent[]): TimelineItem[] {
  return [...events].sort(byMinute).flatMap((e, i): TimelineItem[] => {
    const kind = kindOf(e);
    if (!kind) return [];
    const sub = kind === 'sub';
    const player = (sub ? e.assist.name : e.player.name)?.trim() || (kind === 'var' ? e.detail : 'Unknown');
    const other = (sub ? e.player.name : e.assist.name)?.trim() || null;
    return [
      {
        key: `${i}-${e.time.elapsed}-${e.type}-${e.player.id ?? ''}`,
        side: e.team.id === homeId ? 'home' : 'away',
        minute: minuteLabel(e),
        kind,
        player,
        other,
      },
    ];
  });
}

export interface StatRow {
  label: string;
  home: string;
  away: string;
  /** Home's share of the two, 0 to 1, for the bar. */
  homeShare: number;
}

/** The statistics people read first, with their labels, in this order; a statistic the provider didn't send is left out. */
const STAT_LABELS: [string, string][] = [
  ['expected_goals', 'Expected goals'],
  ['Ball Possession', 'Possession'],
  ['Total Shots', 'Shots'],
  ['Shots on Goal', 'Shots on target'],
  ['Corner Kicks', 'Corners'],
  ['Fouls', 'Fouls'],
  ['Offsides', 'Offsides'],
  ['Yellow Cards', 'Yellow cards'],
  ['Red Cards', 'Red cards'],
  ['Goalkeeper Saves', 'Saves'],
  ['Passes %', 'Pass accuracy'],
];

const numeric = (value: string | number | null | undefined): number => {
  if (value === null || value === undefined) return 0;
  const n = typeof value === 'number' ? value : parseFloat(value);
  return Number.isFinite(n) ? n : 0;
};

const shown = (value: string | number | null | undefined) => (value === null || value === undefined ? '0' : String(value));

export function statRows(stats: readonly TeamStats[], homeId: number): StatRow[] {
  const home = stats.find((s) => s.team.id === homeId);
  const away = stats.find((s) => s.team.id !== homeId);
  if (!home || !away) return [];
  const find = (team: TeamStats, type: string) => team.statistics.find((s) => s.type === type);

  return STAT_LABELS.flatMap(([type, label]): StatRow[] => {
    const h = find(home, type);
    const a = find(away, type);
    if (!h && !a) return [];
    const hv = numeric(h?.value);
    const av = numeric(a?.value);
    const total = hv + av;
    return [{ label, home: shown(h?.value), away: shown(a?.value), homeShare: total === 0 ? 0.5 : hv / total }];
  });
}

export interface LineupView {
  teamId: number;
  name: string;
  formation: string | null;
  coach: string | null;
  starters: { number: number | null; name: string; pos: string | null }[];
  substitutes: { number: number | null; name: string; pos: string | null }[];
}

const person = (p: Lineup['startXI'][number]) => ({ number: p.player.number, name: p.player.name, pos: p.player.pos });

/** Both teams' line-ups, home first. Empty when the provider hasn't published them. */
export function lineups(all: readonly Lineup[], homeId: number): LineupView[] {
  return [...all]
    .sort((a, b) => Number(b.team.id === homeId) - Number(a.team.id === homeId))
    .map((l) => ({
      teamId: l.team.id,
      name: l.team.name,
      formation: l.formation,
      coach: l.coach?.name ?? null,
      starters: l.startXI.map(person),
      substitutes: l.substitutes.map(person),
    }));
}
