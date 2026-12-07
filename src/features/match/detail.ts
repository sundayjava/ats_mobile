import type { Lineup, MatchEvent, TeamStats } from './types';

/**
 * The provider often sends a goal or a card before it has named the player: the event has an id (or not)
 * and no name. A player in either squad is named from the line-ups by id, so the name appears whenever
 * it can; one still unnamed is left empty, and the screens say so instead of printing "Unknown".
 */
export function nameEvents(events: readonly MatchEvent[], lineups: readonly Lineup[]): MatchEvent[] {
  const names = new Map<number, string>();
  for (const l of lineups) {
    for (const { player } of [...(l.startXI ?? []), ...(l.substitutes ?? [])]) {
      if (player.id && player.name?.trim()) names.set(player.id, player.name.trim());
    }
  }
  const named = (p: { id: number | null; name: string | null }) => ({
    id: p.id,
    name: p.name?.trim() || (p.id ? (names.get(p.id) ?? null) : null),
  });
  return events.map((e) => ({ ...e, player: named(e.player), assist: named(e.assist) }));
}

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

export const isOwnGoal = (e: MatchEvent) => detailOf(e).includes('own goal');
export const isPenalty = (e: MatchEvent) => detailOf(e).includes('penalty') && !isMissedPenalty(e);

export const isSecondYellow = (e: MatchEvent) => e.type === 'Card' && detailOf(e).includes('second yellow');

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
      // Unnamed (yet): just the minute, rather than a made-up name.
      const name = e.player.name?.trim();
      const at = name ? `${name} ${minuteLabel(e)}` : minuteLabel(e);
      if (isGoal(e)) {
        const suffix = isOwnGoal(e) ? ' (OG)' : isPenalty(e) ? ' (P)' : '';
        return [{ side, text: `${at}${suffix}` }];
      }
      if (isSendingOff(e)) return [{ side, text: `🟥 ${at}` }];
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
    const player = (sub ? e.assist.name : e.player.name)?.trim() || (kind === 'var' ? (e.detail ?? '') : '');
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
  /** Each side's share of the two, 0 to 1, for its half of the bar. Both 0 when neither has anything, as on the website. */
  homeShare: number;
  awayShare: number;
}

/** The order the website lists statistics in, with the labels it gives them. A type not listed here follows, under the provider's own name. */
const STAT_LABELS: [string, string][] = [
  ['Ball Possession', 'Possession (%)'],
  ['expected_goals', 'Expected goals (xG)'],
  ['Total Shots', 'Total shots'],
  ['Shots on Goal', 'Shots on target'],
  ['Shots off Goal', 'Shots off target'],
  ['Blocked Shots', 'Blocked shots'],
  ['Shots insidebox', 'Shots inside box'],
  ['Shots outsidebox', 'Shots outside box'],
  ['Corner Kicks', 'Corner kicks'],
  ['Offsides', 'Offsides'],
  ['Fouls', 'Fouls'],
  ['Yellow Cards', 'Yellow cards'],
  ['Red Cards', 'Red cards'],
  ['Goalkeeper Saves', 'Goalkeeper saves'],
  ['goals_prevented', 'Goals prevented'],
  ['Total passes', 'Total passes'],
  ['Passes accurate', 'Accurate passes'],
  ['Passes %', 'Pass accuracy (%)'],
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

  // Paired by type, never by position: leagues without xG coverage simply lack those rows.
  const types = [...new Set([...home.statistics, ...away.statistics].map((s) => s.type))];
  const value = (team: TeamStats, type: string) => team.statistics.find((s) => s.type === type)?.value ?? null;
  const rank = (type: string) => {
    const at = STAT_LABELS.findIndex(([t]) => t === type);
    return at === -1 ? STAT_LABELS.length : at;
  };

  return types
    .map((type, i) => ({ type, i }))
    .sort((a, b) => rank(a.type) - rank(b.type) || a.i - b.i)
    .flatMap(({ type }): StatRow[] => {
      const h = value(home, type);
      const a = value(away, type);
      // A statistic neither side has a value for is not worth a row of "0 - 0".
      if (h === null && a === null) return [];
      const total = numeric(h) + numeric(a);
      return [
        {
          label: STAT_LABELS.find(([t]) => t === type)?.[1] ?? type,
          home: shown(h),
          away: shown(a),
          homeShare: total === 0 ? 0 : numeric(h) / total,
          awayShare: total === 0 ? 0 : numeric(a) / total,
        },
      ];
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
