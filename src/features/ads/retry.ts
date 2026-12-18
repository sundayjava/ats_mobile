/**
 * When a banner fails to load (no connection at launch, no ad to give right then), it is asked again after a
 * pause that grows, then every five minutes for as long as the app is open. A brand-new ad unit, or an account
 * still being set up, often has nothing to show for the first hours; giving up after a few minutes would leave
 * the bottom of the app without an ad for the whole session even after ads start flowing.
 */
const PAUSES_MS = [15_000, 30_000, 60_000, 120_000];
const STEADY_MS = 300_000;

/** How long to wait before try number `attempt` (0 = the first retry). */
export const retryDelayMs = (attempt: number): number => PAUSES_MS[attempt] ?? STEADY_MS;
