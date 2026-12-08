/**
 * The competitions with a table, in the order the website features them. Kept in
 * the app (not fetched) so the chips are on screen at once; the ids are the
 * provider's and match the backend's featured list, which is what it will serve.
 */
export interface TableLeague {
  id: number;
  name: string;
  /** The short name for a chip. */
  short: string;
  country: string;
}

export const TABLE_LEAGUES: readonly TableLeague[] = [
  { id: 39, name: 'Premier League', short: 'Premier League', country: 'England' },
  { id: 140, name: 'La Liga', short: 'La Liga', country: 'Spain' },
  { id: 135, name: 'Serie A', short: 'Serie A', country: 'Italy' },
  { id: 78, name: 'Bundesliga', short: 'Bundesliga', country: 'Germany' },
  { id: 61, name: 'Ligue 1', short: 'Ligue 1', country: 'France' },
  { id: 2, name: 'UEFA Champions League', short: 'Champions League', country: 'Europe' },
  { id: 3, name: 'UEFA Europa League', short: 'Europa League', country: 'Europe' },
  { id: 848, name: 'UEFA Europa Conference League', short: 'Conference League', country: 'Europe' },
  { id: 94, name: 'Primeira Liga', short: 'Primeira Liga', country: 'Portugal' },
  { id: 88, name: 'Eredivisie', short: 'Eredivisie', country: 'Netherlands' },
  { id: 203, name: 'Süper Lig', short: 'Süper Lig', country: 'Turkey' },
  { id: 307, name: 'Pro League', short: 'Saudi Pro League', country: 'Saudi Arabia' },
  { id: 40, name: 'Championship', short: 'Championship', country: 'England' },
  { id: 144, name: 'Jupiler Pro League', short: 'Belgian Pro League', country: 'Belgium' },
  { id: 179, name: 'Premiership', short: 'Scottish Premiership', country: 'Scotland' },
];

export const DEFAULT_TABLE_LEAGUE = TABLE_LEAGUES[0]!.id;

export const isTableLeague = (id: unknown): id is number =>
  typeof id === 'number' && TABLE_LEAGUES.some((l) => l.id === id);
