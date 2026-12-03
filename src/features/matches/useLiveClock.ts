import { useSyncExternalStore } from 'react';

import { ClockAnchors, countMinute } from './liveClock';
import { isClockRunning } from './status';

const anchors = new ClockAnchors();

/** One timer for the whole app, running only while some live match is on screen: ten seconds, so a woken phone is never a minute late. */
const TICK_MS = 10_000;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!timer) timer = setInterval(() => listeners.forEach((l) => l()), TICK_MS);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

const idle = () => () => undefined;

export interface LiveClock {
  /** The minute to show, or null when there is no clock. */
  elapsed: number | null;
  /** The clock is running AND still worth believing: the sweep beside the minute reads this. */
  believable: boolean;
}

export interface ClockInput {
  id: number;
  status: { short: string; elapsed: number | null; extra: number | null };
}

/** The minute and whether to believe it, as one string so a row re-renders only when the minute really changes. */
const read = ({ id, status: { short, elapsed, extra } }: ClockInput): string => {
  if (!isClockRunning(short) || elapsed === null) return `${elapsed ?? ''}|0`;
  const at = anchors.anchorAt(id, `${short}|${elapsed}|${extra}`, Date.now());
  const counted = countMinute({ status: short, reportedElapsed: elapsed, ageMs: Date.now() - at });
  // The reported minute wins whenever it is ahead; stoppage minutes are never counted, only reported.
  return `${Math.max(elapsed, counted.value)}|${counted.stale ? 0 : 1}`;
};

/** The match minute advancing on its own between updates, and whether its clock is still believable. */
export function useLiveClock(input: ClockInput): LiveClock {
  // A match with no running clock subscribes to nothing, so a long list of finished matches costs no timer work.
  const running = isClockRunning(input.status.short);
  const value = useSyncExternalStore(running ? subscribe : idle, () => read(input));
  const [minute, ok] = value.split('|');
  return { elapsed: minute === '' ? null : Number(minute), believable: ok === '1' };
}
