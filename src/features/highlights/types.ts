/** One highlights video from an official YouTube channel, as the server describes it. */
export interface Highlight {
  videoId: string;
  title: string;
  channel: string;
  publishedAt: string;
  /** One match's highlights, or a roundup of a whole round. */
  kind: 'match' | 'roundup';
  leagueId: number | null;
  fixtureId: number | null;
  /** Limited in some countries: the player may refuse it there, and the screen then offers YouTube. */
  restricted: boolean;
}

export interface HighlightsPage {
  items: Highlight[];
  page: number;
  hasNext: boolean;
}
