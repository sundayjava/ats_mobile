import { withRecent } from '../useSearch';

describe('recent searches', () => {
  it('puts the newest first and does not repeat', () => {
    expect(withRecent(['arsenal', 'spain'], 'Arsenal')).toEqual(['Arsenal', 'spain']);
  });
  it('keeps five', () => {
    expect(withRecent(['a1', 'b2', 'c3', 'd4', 'e5'], 'new')).toEqual(['new', 'a1', 'b2', 'c3', 'd4']);
  });
  it('ignores a query that is too short', () => {
    expect(withRecent(['arsenal'], ' a ')).toEqual(['arsenal']);
  });
});
