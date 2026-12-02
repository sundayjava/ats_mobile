/** The three views of the Matches screen. */
export const MATCH_TABS = ['live', 'club', 'following'] as const;
export type MatchTab = (typeof MATCH_TABS)[number];

export const DEFAULT_TAB: MatchTab = 'live';
export const TAB_STORAGE_KEY = 'ats.matches-tab';

export const isMatchTab = (value: unknown): value is MatchTab => MATCH_TABS.includes(value as MatchTab);

/** Only Live has the day strip. Following is about today, and "Your club" is its own run of matches. */
export const usesDayStrip = (tab: MatchTab) => tab === 'live';

/** Live and Following read the day's matches; "Your club" reads the club's own. */
export const usesDayMatches = (tab: MatchTab) => tab !== 'club';
