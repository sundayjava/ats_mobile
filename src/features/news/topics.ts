import type { ArticleSummary } from './types';

/**
 * The subjects a block of headlines can be about. A story belongs to one when its
 * TITLE names it (or the editor tagged it with the name): "Premier League", "La
 * Liga" and so on. Both are checked because a title often doesn't say the
 * competition ("Arsenal title chase" is a Premier League story) while the tag does.
 */
export interface Topic {
  id: string;
  label: string;
  aliases: readonly string[];
}

export const TOPICS: readonly Topic[] = [
  { id: 'premier-league', label: 'Premier League', aliases: ['premier league', 'epl'] },
  { id: 'la-liga', label: 'La Liga', aliases: ['la liga', 'laliga'] },
  { id: 'serie-a', label: 'Serie A', aliases: ['serie a'] },
  { id: 'bundesliga', label: 'Bundesliga', aliases: ['bundesliga'] },
  { id: 'ligue-1', label: 'Ligue 1', aliases: ['ligue 1'] },
  { id: 'champions-league', label: 'Champions League', aliases: ['champions league', 'ucl'] },
  { id: 'europa-league', label: 'Europa League', aliases: ['europa league', 'conference league'] },
  { id: 'saudi', label: 'Saudi Pro League', aliases: ['saudi pro league', 'saudi league', 'roshn saudi league'] },
  { id: 'eredivisie', label: 'Eredivisie', aliases: ['eredivisie'] },
  { id: 'primeira-liga', label: 'Primeira Liga', aliases: ['primeira liga'] },
  { id: 'super-lig', label: 'Süper Lig', aliases: ['süper lig', 'super lig'] },
  { id: 'world-cup', label: 'World Cup', aliases: ['world cup'] },
  { id: 'transfers', label: 'Transfers', aliases: ['transfer', 'transfers', 'signing', 'signings'] },
];

/** A letter or digit, including accented ones: what makes "epl" in "people" not a match for "epl". */
const isWordChar = (c: string | undefined) => !!c && /[a-z0-9À-ɏ]/i.test(c);

/** `alias` appears in `text` as a whole word or phrase, not inside another word. */
export function mentions(text: string, alias: string): boolean {
  const haystack = text.toLowerCase();
  let from = 0;
  for (;;) {
    const at = haystack.indexOf(alias, from);
    if (at === -1) return false;
    if (!isWordChar(haystack[at - 1]) && !isWordChar(haystack[at + alias.length])) return true;
    from = at + 1;
  }
}

/** The topics a story is about, in the order TOPICS lists them. */
export function topicsOf(article: Pick<ArticleSummary, 'title' | 'tags'>): Topic[] {
  return TOPICS.filter((topic) =>
    topic.aliases.some((alias) => mentions(article.title, alias) || (article.tags ?? []).some((tag) => mentions(tag, alias) && tag.trim().length <= alias.length + 12)),
  );
}
