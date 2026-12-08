/**
 * Lets a pull-to-refresh get past the shared copy a CDN keeps for everyone, without letting a crowd of pulls
 * flood the server.
 *
 * A pull asks for the list with `fresh=<n>` added, a value the server ignores. To the CDN that is a different address,
 * so it fetches from the server instead of handing back its copy. `n` only changes every FRESH_WINDOW_MS: everyone who
 * pulls within the same window asks for the SAME address, so the CDN goes to the server once for all of them and
 * serves the rest from that one answer. A thousand simultaneous pulls cost the server one request, not a thousand.
 */
export const FRESH_WINDOW_MS = 20_000;

const wanted = new Set<string>();

/** The next read for this key (the first page, a league's table) will skip the CDN's older copy. */
export const askForFresh = (key: string) => void wanted.add(key);

/** `&fresh=<window>` once after `askForFresh(key)`, otherwise nothing. For a path that already has a query string. */
export function freshParam(key: string, now = Date.now()): string {
  return wanted.delete(key) ? `&fresh=${Math.floor(now / FRESH_WINDOW_MS)}` : '';
}
