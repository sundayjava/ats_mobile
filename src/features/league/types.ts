import type { StatLine } from '@/features/player/types';

export interface LeaguePage {
  league: { id: number; name: string; country: string };
  season: number;
  /** One of the featured competitions: the only kind with Statistics and Injuries. */
  featured: boolean;
}

export type LeaderKind = 'scorers' | 'assists' | 'yellow' | 'red';

export interface Leader extends StatLine {
  player: { id: number; name: string; age: number | null; nationality: string | null };
}
