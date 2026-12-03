/** A match as the backend's /mobile/fixtures sends it. */
export interface Fixture {
  id: number;
  date: string;
  status: { short: string; elapsed: number | null; extra: number | null };
  league: { id: number; name: string; country: string };
  home: { id: number; name: string };
  away: { id: number; name: string };
  goals: { home: number | null; away: number | null };
}

const LIVE = new Set(['1H', 'HT', '2H', 'ET', 'BT', 'P', 'LIVE']);
const FINISHED = new Set(['FT', 'AET', 'PEN', 'WO', 'AWD']);

export const isLive = (f: Fixture) => LIVE.has(f.status.short);
export const isFinishedStatus = (short: string | undefined) => !!short && FINISHED.has(short);
export const isFinished = (f: Fixture) => FINISHED.has(f.status.short);
export const hasStarted = (f: Fixture) => isLive(f) || isFinished(f);
