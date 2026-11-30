import { POPULAR_CLUBS } from '../popular';
import { parseSaved } from '../store';

describe('the clubs shown before anyone searches', () => {
  it('lists at least five, each club once', () => {
    expect(POPULAR_CLUBS.length).toBeGreaterThanOrEqual(5);
    expect(new Set(POPULAR_CLUBS.map((c) => c.id)).size).toBe(POPULAR_CLUBS.length);
    expect(new Set(POPULAR_CLUBS.map((c) => c.name)).size).toBe(POPULAR_CLUBS.length);
  });

  it('gives every club what the app needs to save it, so choosing one can never produce a broken club', () => {
    for (const club of POPULAR_CLUBS) {
      expect(parseSaved(JSON.stringify({ clubs: [club] })).clubs).toEqual([club]);
    }
  });

  it('puts the Premier League first, where most readers are', () => {
    expect(POPULAR_CLUBS[0]!.league.name).toBe('Premier League');
  });
});
