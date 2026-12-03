import { type Fixture, isFinished, isLive } from './types';

export type StatusTone = 'live' | 'finished' | 'upcoming';

export interface StatusLabel {
  text: string;
  tone: StatusTone;
}

/** Stopped clocks carry no minute: showing "null'" there is how it once reached the website. */
const STOPPED: Record<string, string> = { HT: 'HT', BT: 'Break', P: 'Pens' };

/**
 * What to show where a match's time goes: the minute while it is played, a
 * result once it is over, the kick-off time before. `formatTime` turns an ISO
 * time into the person's local clock (injected so this stays pure and testable).
 */
export function statusLabel(fixture: Fixture, formatTime: (iso: string) => string, counted?: number | null): StatusLabel {
  const { short, extra } = fixture.status;
  // The minute counted since the last update, when there is one; stoppage is only ever what the provider reports.
  const elapsed = !extra && counted != null ? counted : fixture.status.elapsed;

  if (isLive(fixture)) {
    const stopped = STOPPED[short];
    if (stopped) return { text: stopped, tone: 'live' };
    if (elapsed == null) return { text: 'Live', tone: 'live' };
    return { text: extra ? `${elapsed}+${extra}'` : `${elapsed}'`, tone: 'live' };
  }

  if (isFinished(fixture)) return { text: short, tone: 'finished' };

  if (short === 'NS' || short === 'TBD') {
    return { text: short === 'TBD' ? 'TBD' : formatTime(fixture.date), tone: 'upcoming' };
  }

  // Postponed, cancelled, abandoned, suspended...: the code says it.
  return { text: short, tone: 'upcoming' };
}

/** Statuses in which the match clock is actually moving: a half, or extra time (not half time, a break or a shootout). */
const CLOCK_RUNNING = new Set(['1H', '2H', 'ET', 'LIVE']);

/** Whether to show the "still running" sweep under the minute: only while the clock genuinely moves. */
export const isClockRunning = (short: string): boolean => CLOCK_RUNNING.has(short);
