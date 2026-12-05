import { routeForLink } from '../open';

describe('where a notification tap goes', () => {
  it('opens a match, a club and an article', () => {
    expect(routeForLink('alltimescores://match/123')).toBe('/match/123');
    expect(routeForLink('alltimescores://team/42')).toBe('/team/42');
    expect(routeForLink('alltimescores://news/transfers/star-signs')).toBe('/news/transfers/star-signs');
    expect(routeForLink('alltimescores://news/news/big%20story')).toBe('/news/news/big%20story');
    expect(routeForLink('alltimescores://matches')).toBe('/matches');
  });

  it('ignores anything that is not one of our screens', () => {
    expect(routeForLink(undefined)).toBeNull();
    expect(routeForLink('https://evil.example/match/1')).toBeNull();
    expect(routeForLink('alltimescores://match/abc')).toBeNull();
    expect(routeForLink('alltimescores://admin/1')).toBeNull();
    expect(routeForLink('alltimescores://news/only-one')).toBeNull();
    expect(routeForLink('alltimescores://match/1/../../x')).toBeNull();
  });
});
