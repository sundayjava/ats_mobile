import about from '@/content/pages/about.json';
import contact from '@/content/pages/contact.json';
import cookies from '@/content/pages/cookies.json';
import disclaimer from '@/content/pages/disclaimer.json';
import privacy from '@/content/pages/privacy.json';
import terms from '@/content/pages/terms.json';

export interface PageRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
  href?: string;
}

export type PageBlock = { type: 'h'; level: 2 | 3; text: string } | { type: 'p' | 'li'; runs: PageRun[] };

export interface InfoPage {
  slug: string;
  title: string;
  updated: string | null;
  blocks: PageBlock[];
}

/**
 * The website's information pages, as data inside the app: they open as screens of the app, work offline, and
 * need no web view. The files in src/content/pages are made from the website's own pages (see scripts/pages.mjs).
 */
export const PAGES: Record<string, InfoPage> = {
  about: about as InfoPage,
  privacy: privacy as InfoPage,
  terms: terms as InfoPage,
  cookies: cookies as InfoPage,
  disclaimer: disclaimer as InfoPage,
  contact: contact as InfoPage,
};

export const pageFor = (slug: unknown): InfoPage | null => (typeof slug === 'string' && Object.hasOwn(PAGES, slug) ? PAGES[slug]! : null);

export type LinkTarget = { kind: 'page'; slug: string } | { kind: 'site'; path: string } | { kind: 'mail'; url: string } | { kind: 'web'; url: string };

/** Where a link in a page goes: another page of the app, the website for what the app doesn't have, mail, or the web. */
export function targetForLink(href: string): LinkTarget | null {
  if (href.startsWith('mailto:')) return { kind: 'mail', url: href };
  if (/^https:\/\//i.test(href)) return { kind: 'web', url: href };
  const m = /^\/[a-z]{2}(\/[^?#]*)?(?:[?#].*)?$/.exec(href);
  if (!m) return null;
  const path = (m[1] ?? '').replace(/\/$/, '');
  const slug = path.slice(1);
  return pageFor(slug) ? { kind: 'page', slug } : { kind: 'site', path };
}
