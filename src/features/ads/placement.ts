/**
 * Where ads go in a scrolling list.
 *
 * Ads live INSIDE the list, between the things people came for, and scroll away
 * with them; nothing is fixed to the screen. Spacing is deliberate: far enough
 * apart that the list still reads as a list, never first, never last, and with
 * a ceiling per screen, because an app that feels like a billboard is deleted,
 * and one that's pleasant to read gets opened again (which is where the income is).
 */
export interface AdRule {
  /** Content rows before the first ad. */
  first: number;
  /** Content rows between one ad and the next. */
  every: number;
  /** The most ads on one screen. */
  max: number;
  /** An ad is not placed if fewer content rows than this would follow it. */
  minAfter: number;
}

/** Matches are short rows, so a few more of them fit between ads than of news cards. */
export const MATCH_LIST_ADS: AdRule = { first: 6, every: 7, max: 4, minAfter: 2 };
export const NEWS_LIST_ADS: AdRule = { first: 3, every: 4, max: 4, minAfter: 1 };

export interface AdRow {
  type: 'ad';
  key: string;
}

/**
 * `rows` with ads inserted after every `rule.every`-th content row (after
 * `rule.first` for the first). `isContent` says which rows count: a heading is
 * not content, so ads are never counted into, or stranded after, one.
 */
export function insertAds<T>(rows: readonly T[], isContent: (row: T) => boolean, rule: AdRule): (T | AdRow)[] {
  const totalContent = rows.filter(isContent).length;
  const out: (T | AdRow)[] = [];
  let seen = 0;
  let placed = 0;
  let nextAt = rule.first;

  for (const row of rows) {
    out.push(row);
    if (!isContent(row)) continue;
    seen += 1;

    if (seen === nextAt && placed < rule.max && totalContent - seen >= rule.minAfter) {
      out.push({ type: 'ad', key: `ad-${placed}` });
      placed += 1;
      nextAt += rule.every;
    }
  }
  return out;
}
