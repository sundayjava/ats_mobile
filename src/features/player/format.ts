import type { Absence, StatLine, Trophy } from './types';

/** "2025/26": the season that starts in that year. */
export const seasonLabel = (year: number) => `${year}/${String(year + 1).slice(-2)}`;

/** "5 Sep 2001", or null. */
export function dateLabel(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

/** Whole days between two ISO dates, both ends counted, or null when either is missing. */
export function absenceDays(a: Absence): number | null {
  if (!a.start || !a.end) return null;
  const days = (Date.parse(`${a.end.slice(0, 10)}T00:00:00Z`) - Date.parse(`${a.start.slice(0, 10)}T00:00:00Z`)) / 86_400_000;
  return Number.isFinite(days) && days >= 0 ? Math.round(days) + 1 : null;
}

export function duration(days: number): string {
  if (days < 14) return `${days} ${days === 1 ? 'day' : 'days'}`;
  if (days < 60) return `${Math.round(days / 7)} weeks`;
  return `${Math.round(days / 30)} months`;
}

const num = (v: number | null) => (v === null ? null : v.toLocaleString('en-GB'));
const ratio = (won: number | null, total: number | null) => (won === null || total === null || total === 0 ? null : `${won}/${total}`);

/** The expandable detail of one season line, grouped as on the website. Empty groups and empty rows are left out. */
export function statGroups(l: StatLine): { key: string; items: [string, string][] }[] {
  const groups: { key: string; items: [string, string | null][] }[] = [
    { key: 'appearances', items: [['played', num(l.appearances)], ['started', num(l.lineups)], ['minutes', num(l.minutes)], ['rating', l.rating ? Number(l.rating).toFixed(2) : null]] },
    {
      key: 'attacking',
      items: [['goals', num(l.goals)], ['assists', num(l.assists)], ['shots', num(l.shots)], ['shotsOn', num(l.shotsOn)], ['dribbles', ratio(l.dribblesWon, l.dribblesTried)], ['pensScored', num(l.penaltiesScored)], ['pensMissed', num(l.penaltiesMissed)]],
    },
    { key: 'passing', items: [['passes', num(l.passes)], ['keyPasses', num(l.keyPasses)], ['passAccuracy', l.passAccuracy === null ? null : `${l.passAccuracy}%`]] },
    { key: 'defending', items: [['duels', ratio(l.duelsWon, l.duelsTotal)], ['tackles', num(l.tackles)], ['interceptions', num(l.interceptions)], ['blocks', num(l.blocks)]] },
    { key: 'discipline', items: [['yellow', num(l.yellow)], ['yellowRed', num(l.yellowRed)], ['red', num(l.red)], ['foulsCommitted', num(l.foulsCommitted)], ['foulsDrawn', num(l.foulsDrawn)]] },
    { key: 'goalkeeping', items: [['saves', l.saves ? num(l.saves) : null], ['conceded', l.conceded ? num(l.conceded) : null]] },
  ];
  return groups
    .map((g) => ({ key: g.key, items: g.items.filter((i): i is [string, string] => i[1] !== null) }))
    .filter((g) => g.items.length > 0);
}

export const sum = (lines: readonly StatLine[], pick: (l: StatLine) => number | null) => lines.reduce((s, l) => s + (pick(l) ?? 0), 0);

const isWin = (place: string) => place.toLowerCase() === 'winner';
const rank = (place: string) => {
  if (isWin(place)) return 0;
  const m = /^(\d+)(st|nd|rd|th) place/i.exec(place);
  return m ? Number(m[1]) : 1000;
};

export interface TrophyGroup {
  place: string;
  won: boolean;
  count: number;
  competitions: { league: string; country: string; seasons: string[] }[];
}

/** Honours by what they were (won, 2nd place…), then competition, seasons newest first. */
export function groupTrophies(trophies: readonly Trophy[]): TrophyGroup[] {
  const byPlace = new Map<string, Map<string, { league: string; country: string; seasons: string[] }>>();
  for (const t of trophies) {
    const comps = byPlace.get(t.place) ?? new Map();
    const key = `${t.league}|${t.country}`;
    const entry = comps.get(key) ?? { league: t.league, country: t.country, seasons: [] };
    if (t.season) entry.seasons.push(t.season);
    comps.set(key, entry);
    byPlace.set(t.place, comps);
  }
  return [...byPlace.entries()]
    .map(([place, comps]) => {
      const competitions = [...comps.values()]
        .map((c) => ({ ...c, seasons: [...c.seasons].sort().reverse() }))
        .sort((a, b) => b.seasons.length - a.seasons.length || a.league.localeCompare(b.league));
      return { place, won: isWin(place), competitions, count: competitions.reduce((n, c) => n + Math.max(c.seasons.length, 1), 0) };
    })
    .sort((a, b) => rank(a.place) - rank(b.place) || a.place.localeCompare(b.place));
}

/** "B. Saka" read as "Bukayo Saka" when the first name starts with that initial; anything else as the provider has it. */
export function displayName(name: string, firstname: string | null): string {
  const m = /^([A-Za-zÀ-ÿ])\.\s+(.+)$/.exec(name.trim());
  const given = firstname?.trim().split(/\s+/)[0];
  if (!m || !given) return name;
  return given.toLowerCase().startsWith(m[1]!.toLowerCase()) ? `${given} ${m[2]}` : name;
}
