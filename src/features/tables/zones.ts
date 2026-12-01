/**
 * The colour beside a position: what that place means. The provider describes it
 * in words ("Promotion - Champions League (Group Stage)", "Relegation - Championship"),
 * so the colour is worked out from the words, and anything not recognised is
 * simply not coloured, never wrongly coloured.
 */
export type ZoneKind = 'champions' | 'europa' | 'conference' | 'promotion' | 'relegation' | 'playoff' | 'other';

export const ZONE_COLOUR: Record<ZoneKind, string> = {
  champions: '#2563eb',
  europa: '#f97316',
  conference: '#14b8a6',
  promotion: '#16a34a',
  relegation: '#dc2626',
  playoff: '#a855f7',
  other: '#9ca3af',
};

export function zoneKind(description: string | null): ZoneKind | null {
  if (!description) return null;
  const text = description.toLowerCase();

  if (text.includes('relegation') && !text.includes('play')) return 'relegation';
  if (text.includes('relegation') || text.includes('play off') || text.includes('play-off') || text.includes('playoff')) return 'playoff';
  if (text.includes('conference')) return 'conference';
  if (text.includes('europa')) return 'europa';
  if (text.includes('champions league')) return 'champions';
  if (text.includes('promotion')) return 'promotion';
  if (text.includes('qualification') || text.includes('qualif')) return 'other';
  return 'other';
}

/** The legend: each distinct zone in a table once, in first-appearance order, with its provider wording. */
export function legend(rows: readonly { zone: string | null }[]): { kind: ZoneKind; label: string }[] {
  const seen = new Map<ZoneKind, string>();
  for (const row of rows) {
    const kind = zoneKind(row.zone);
    if (kind && row.zone && !seen.has(kind)) seen.set(kind, row.zone);
  }
  return [...seen].map(([kind, label]) => ({ kind, label }));
}

export type Result = 'W' | 'D' | 'L';

/** The latest five results of a club's "WDLWW" form string, oldest first, ignoring anything that isn't a result. */
export function formResults(form: string | null | undefined, count = 5): Result[] {
  const results = [...(form ?? '').toUpperCase()].filter((c): c is Result => c === 'W' || c === 'D' || c === 'L');
  return results.slice(-count);
}
