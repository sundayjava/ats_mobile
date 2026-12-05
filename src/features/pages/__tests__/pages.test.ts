import { PAGES, pageFor, targetForLink } from '../pages';

describe('information pages', () => {
  it('holds the six pages, each with a title and text', () => {
    expect(Object.keys(PAGES).sort()).toEqual(['about', 'contact', 'cookies', 'disclaimer', 'privacy', 'terms']);
    for (const page of Object.values(PAGES)) {
      expect(page.title.length).toBeGreaterThan(2);
      expect(page.blocks.length).toBeGreaterThan(5);
    }
  });

  it('finds a page by its slug and nothing else', () => {
    expect(pageFor('privacy')?.title).toBe('Privacy Policy');
    expect(pageFor('toString')).toBeNull();
    expect(pageFor(undefined)).toBeNull();
  });

  it('keeps no unreadable address-protection link in the text', () => {
    const json = JSON.stringify(PAGES);
    expect(json).not.toContain('email-protection');
    expect(json).not.toContain('[email');
  });
});

describe('where a link in a page goes', () => {
  it('opens another page inside the app', () => {
    expect(targetForLink('/en/privacy')).toEqual({ kind: 'page', slug: 'privacy' });
    expect(targetForLink('/en/cookies')).toEqual({ kind: 'page', slug: 'cookies' });
  });
  it('sends what the app has no screen for to the website', () => {
    expect(targetForLink('/en/football/competitions')).toEqual({ kind: 'site', path: '/football/competitions' });
  });
  it('opens mail and the web, and ignores anything else', () => {
    expect(targetForLink('mailto:a@b.com?subject=x')).toEqual({ kind: 'mail', url: 'mailto:a@b.com?subject=x' });
    expect(targetForLink('https://ndpc.gov.ng')).toEqual({ kind: 'web', url: 'https://ndpc.gov.ng' });
    expect(targetForLink('javascript:alert(1)')).toBeNull();
    expect(targetForLink('http://insecure.example')).toBeNull();
  });
});
