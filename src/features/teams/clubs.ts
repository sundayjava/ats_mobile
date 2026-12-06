import type { StandingsGroup } from '@/features/tables/types';

export interface ClubTile {
  id: number;
  name: string;
}

/** Each club of a competition once, A to Z, from its table (a cup's groups would list a club once per group). */
export function clubsOf(groups: readonly StandingsGroup[] | undefined): ClubTile[] {
  const seen = new Set<number>();
  const out: ClubTile[] = [];
  for (const group of groups ?? []) {
    for (const row of group.rows) {
      if (seen.has(row.team.id)) continue;
      seen.add(row.team.id);
      out.push({ id: row.team.id, name: row.team.name });
    }
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

/** The clubs whose name contains the words typed, ignoring case and accents ("atletico" finds Atlético). */
export function matching(clubs: readonly ClubTile[], text: string): ClubTile[] {
  const fold = (value: string) => value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const wanted = fold(text.trim());
  return wanted ? clubs.filter((club) => fold(club.name).includes(wanted)) : [...clubs];
}

/** Pads a list with empty places so the last row of a grid is as wide as the others and its tiles stay the same size. */
export function padToRows<T>(items: readonly T[], columns: number): (T | null)[] {
  const rest = items.length % columns;
  return rest === 0 ? [...items] : [...items, ...Array.from({ length: columns - rest }, () => null)];
}
