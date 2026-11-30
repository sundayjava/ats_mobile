import type { Club } from './store';

const league = (id: number, name: string, country: string) => ({ id, name, country });

const PL = league(39, 'Premier League', 'England');
const LALIGA = league(140, 'La Liga', 'Spain');
const BUNDESLIGA = league(78, 'Bundesliga', 'Germany');
const SERIE_A = league(135, 'Serie A', 'Italy');
const LIGUE_1 = league(61, 'Ligue 1', 'France');

/**
 * Clubs offered before anyone has typed anything: most people want one of the
 * biggest, and choosing from a short list is faster than searching. Kept in the
 * app, not fetched, so it is on screen the instant the picker opens. The ids
 * are the provider's (checked against the backend's own club search), and the
 * order is the one people expect: England first, then the other big leagues.
 */
export const POPULAR_CLUBS: readonly Club[] = [
  { id: 42, name: 'Arsenal', league: PL },
  { id: 33, name: 'Manchester United', league: PL },
  { id: 40, name: 'Liverpool', league: PL },
  { id: 50, name: 'Manchester City', league: PL },
  { id: 49, name: 'Chelsea', league: PL },
  { id: 47, name: 'Tottenham', league: PL },
  { id: 541, name: 'Real Madrid', league: LALIGA },
  { id: 529, name: 'Barcelona', league: LALIGA },
  { id: 530, name: 'Atletico Madrid', league: LALIGA },
  { id: 157, name: 'Bayern München', league: BUNDESLIGA },
  { id: 165, name: 'Borussia Dortmund', league: BUNDESLIGA },
  { id: 85, name: 'Paris Saint Germain', league: LIGUE_1 },
  { id: 496, name: 'Juventus', league: SERIE_A },
  { id: 505, name: 'Inter', league: SERIE_A },
  { id: 489, name: 'AC Milan', league: SERIE_A },
  { id: 492, name: 'Napoli', league: SERIE_A },
];
