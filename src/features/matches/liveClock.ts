/**
 * Counting a match clock between updates, as the website does.
 *
 * The provider's minute reaches the phone when a list refreshes (about every half minute to two minutes),
 * so left alone a clock jumps 70', 72', 74' and looks stalled in between. A football clock is the rare
 * live value that can be predicted: while it runs it advances a minute per minute. So the last reported
 * minute is an anchor and the minutes since are counted here, which costs no request.
 *
 * The count is bounded, because it is invented: a match ends through a single status change (FT), and a
 * phone that missed it would otherwise watch the clock run on past full time.
 */

/** The last minute the PROVIDER ever reports for a period; stoppage arrives separately, in `extra`, and is never guessed. */
const REGULATION_END: Record<string, number> = { '1H': 45, '2H': 90, ET: 120, LIVE: 90 };

/** How far past regulation a match is still believed to be live: stoppage of eight or ten minutes is ordinary. */
export const STOPPAGE_GRACE_MINUTES = 15;

/** How much counted time is believed: guards against a long-suspended phone producing a wild jump. */
export const MAX_COUNTED_MS = 10 * 60_000;

export interface CountedMinute {
  /** The reported minute plus the whole minutes since, pinned at the period's end. */
  value: number;
  /** True when the match should have ended by now: an update that should have arrived has not. */
  stale: boolean;
}

export function countMinute({ status, reportedElapsed, ageMs }: { status: string; reportedElapsed: number; ageMs: number }): CountedMinute {
  // Never below the provider's own figure: if it says 97 in a second half, 97 is the truth.
  const regulation = Math.max(REGULATION_END[status] ?? Infinity, reportedElapsed);
  const age = Math.max(0, ageMs);
  const counted = reportedElapsed + Math.floor(Math.min(age, MAX_COUNTED_MS) / 60_000);
  const plausibleRemainingMinutes = regulation + STOPPAGE_GRACE_MINUTES - reportedElapsed;
  return { value: Math.min(counted, regulation), stale: age > plausibleRemainingMinutes * 60_000 };
}

/**
 * When each live match's reported minute was first seen, shared by every screen: a match is counted from
 * ONE moment, so the list row and the match screen opened from it always agree (never going backwards on a tap).
 * Only the latest report of each match is kept.
 */
export class ClockAnchors {
  private anchors = new Map<number, { report: string; at: number }>();

  anchorAt(fixtureId: number, report: string, now: number): number {
    const known = this.anchors.get(fixtureId);
    if (known && known.report === report) return known.at;
    this.anchors.set(fixtureId, { report, at: now });
    return now;
  }
}
