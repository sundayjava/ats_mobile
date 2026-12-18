import { LOW_END } from '@/lib/low-end';

/**
 * Where ads go in a scrolling list.
 *
 * Ads live INSIDE the list, between the things people came for, and scroll away
 * with them; nothing is fixed to the screen. Spacing is deliberate: far enough
 * apart that the list still reads as a list, and never first or last. They go
 * on for as long as the list does; it is the spacing, not a cap, that keeps
 * the app pleasant to read.
 */
export interface AdRule {
  /** Content rows before the first ad. */
  first: number;
  /**
   * Content rows between one ad and the next, as a pattern that repeats for as
   * long as the list goes on: [7, 6, 8] means gaps of 7, 6, 8, 7, 6, 8... A
   * pattern rather than one number, so the ads don't fall into a rhythm that
   * people learn to scroll past.
   */
  gaps: readonly number[];
  /** An ad is not placed if fewer content rows than this would follow it. */
  minAfter: number;
}

/** Matches are short rows: the first ad early, after 5, then wide gaps of 14, 13, 16 repeating to the end of the list. */
export const MATCH_LIST_ADS: AdRule = { first: 5, gaps: [14, 13, 16], minAfter: 1 };
/**
 * The news feed is made of BLOCKS (a lead story, a row of two, a headlines list), so
 * ads sit between blocks, never inside one: after the second block, then after every
 * third block, so a few stories between ads.
 */
export const NEWS_FEED_ADS: AdRule = { first: 2, gaps: [3], minAfter: 1 };

/**
 * A grid of clubs, drawn one row of three at a time: the ad comes after the second row, so it is in the first screen
 * a visitor sees and not at the foot of a long list; then one every eight rows.
 */
export const TEAM_GRID_ADS: AdRule = { first: 2, gaps: [8], minAfter: 1 };

/** Highlight cards are tall (a picture and two lines): the first ad after three, then every six or five, never last. */
export const HIGHLIGHT_LIST_ADS: AdRule = { first: 3, gaps: [6, 5], minAfter: 1 };

/**
 * An article's body: counted in paragraphs (headings, lists, quotes and images are not), an ad after the
 * third, then after every fifth or fourth, and never after the last one. (The article's first ad is not
 * here: it sits right under the author and date line, in the screen itself.)
 */
export const ARTICLE_ADS: AdRule = { first: 3, gaps: [5, 4], minAfter: 1 };

/** The match summary is a long feed of cards: the first ad after five, then one every sixteen, never right at the end. */
export const SUMMARY_FEED_ADS: AdRule = { first: 5, gaps: [16], minAfter: 2 };

/**
 * On a phone with little memory every ad is a whole web view, and several at once make the lists stutter:
 * the ads keep their place but sit twice as far apart, so such a phone carries about half as many.
 */
export const thinned = (rule: AdRule): AdRule => ({ ...rule, gaps: rule.gaps.map((g) => g * 2) });

export interface AdRow {
  type: 'ad';
  key: string;
}

/**
 * `rows` with ads inserted after every `rule.every`-th content row (after
 * `rule.first` for the first). `isContent` says which rows count: a heading is
 * not content, so ads are never counted into, or stranded after, one.
 */
export function insertAds<T>(rows: readonly T[], isContent: (row: T) => boolean, given: AdRule): (T | AdRow)[] {
  const rule = LOW_END ? thinned(given) : given;
  const totalContent = rows.filter(isContent).length;
  const out: (T | AdRow)[] = [];
  let seen = 0;
  let placed = 0;
  let nextAt = rule.first;

  for (const row of rows) {
    out.push(row);
    if (!isContent(row)) continue;
    seen += 1;

    if (seen === nextAt && totalContent - seen >= rule.minAfter) {
      out.push({ type: 'ad', key: `ad-${placed}` });
      placed += 1;
      nextAt += rule.gaps[(placed - 1) % rule.gaps.length]!;
    }
  }
  return out;
}

/**
 * A screen's list gets a second ad when it is long: more than this many rows, and the screen's own ad at
 * the foot is joined by one inside the list, after the fifth row, then one every sixteen. A short list keeps only the one at the foot.
 */
export const LONG_LIST_ROWS = 10;
export const LONG_LIST_ADS: AdRule = { first: 5, gaps: [16], minAfter: 2 };

/** `rows` with one ad inside them when there are more than `LONG_LIST_ROWS` content rows; unchanged otherwise. */
export function withLongListAd<T>(rows: readonly T[], isContent: (row: T) => boolean): (T | AdRow)[] {
  return rows.filter(isContent).length > LONG_LIST_ROWS ? insertAds(rows, isContent, LONG_LIST_ADS) : [...rows];
}
