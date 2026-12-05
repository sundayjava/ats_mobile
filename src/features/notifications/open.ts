/**
 * Where a tap on a notification goes.
 *
 * The backend puts a link in each notification (alltimescores://match/123, alltimescores://news/<category>/<slug>).
 * Only links to screens the app has are followed, and the path is rebuilt from checked pieces, so a
 * crafted notification cannot send the app anywhere else.
 */
const ID = /^\d{1,10}$/;
const SLUG = /^[\w.~%-]{1,200}$/;

export function routeForLink(link: unknown): string | null {
  if (typeof link !== 'string') return null;
  const m = /^alltimescores:\/\/([a-z]+)(?:\/([^/?#]+))?(?:\/([^/?#]+))?\/?(?:[?#].*)?$/.exec(link);
  if (!m) return null;
  const [, screen, a, b] = m;

  if (screen === 'matches') return a ? null : '/matches';
  if ((screen === 'match' || screen === 'team' || screen === 'player' || screen === 'league' || screen === 'coach') && a && !b && ID.test(a)) {
    return `/${screen}/${a}`;
  }
  if (screen === 'news' && a && b && SLUG.test(a) && SLUG.test(b)) return `/news/${a}/${b}`;
  return null;
}
