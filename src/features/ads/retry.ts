/**
 * When a banner fails to load (no connection at launch, no ad to give right then), it is asked again
 * after a pause that grows, and given up on after a few tries so a phone that can never be filled is
 * not asking for ever.
 */
const PAUSES_MS = [15_000, 30_000, 60_000, 120_000];

/** How long to wait before try number `attempt` (0 = the first retry), or null to stop trying. */
export const retryDelayMs = (attempt: number): number | null => PAUSES_MS[attempt] ?? null;
