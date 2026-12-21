/** The four views of the Matches screen. */
export const MATCH_TABS = ['all', 'live', 'club', 'following'] as const;
export type MatchTab = (typeof MATCH_TABS)[number];

export const DEFAULT_TAB: MatchTab = 'all';
export const TAB_STORAGE_KEY = 'ats.matches-view';
/** Where the view was saved when there were three tabs and "live" meant the whole day. */
export const OLD_TAB_STORAGE_KEY = 'ats.matches-tab';

export const isMatchTab = (value: unknown): value is MatchTab => MATCH_TABS.includes(value as MatchTab);

/** The view to open on: the one last used, or what an older version of the app saved. */
export function savedTab(saved: string | null, old: string | null): MatchTab {
  if (isMatchTab(saved)) return saved;
  if (old === 'live') return 'all';
  return isMatchTab(old) ? old : DEFAULT_TAB;
}

/** Only All has the day strip. Live and Following are about today, and "Your club" is its own run of matches. */
export const usesDayStrip = (tab: MatchTab) => tab === 'all';

/** All, Live and Following read the day's matches; "Your club" reads the club's own. */
export const usesDayMatches = (tab: MatchTab) => tab !== 'club';
