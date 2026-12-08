import { getLocales } from 'expo-localization';

import type { Highlight } from './types';

/** The country the phone is set to ("NG"), or null when it does not say. */
export const deviceRegion = (): string | null => getLocales()[0]?.regionCode?.toUpperCase() ?? null;

/**
 * Whether a video can play in a country. YouTube refuses a limited video there however it is opened (in the app,
 * or on YouTube itself), so one that cannot play is left out rather than offered and failed. With no known country,
 * or no known limit, it is offered.
 */
export function playableIn(highlight: Pick<Highlight, 'regions'>, region: string | null): boolean {
  const regions = highlight.regions;
  if (!regions || !region) return true;
  if (regions.allowed) return regions.allowed.includes(region);
  if (regions.blocked) return !regions.blocked.includes(region);
  return true;
}
