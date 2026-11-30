import { parseSaved } from '../store';

const club = { id: 42, name: 'Arsenal', league: { id: 39, name: 'Premier League', country: 'England' } };

describe('reading the saved club back', () => {
  it('reads a good one', () => {
    expect(parseSaved(JSON.stringify({ club, skipped: false }))).toEqual({ club, skipped: false });
    expect(parseSaved(JSON.stringify({ club: null, skipped: true }))).toEqual({ club: null, skipped: true });
  });

  it('treats nothing, rubbish and damaged data as "nothing saved"', () => {
    const empty = { club: null, skipped: false };
    expect(parseSaved(null)).toEqual(empty);
    expect(parseSaved('not json')).toEqual(empty);
    expect(parseSaved('{"club":{"id":-1,"name":"x"}}')).toEqual(empty);
    expect(parseSaved(JSON.stringify({ club: { ...club, id: 'abc' } }))).toEqual(empty);
    expect(parseSaved(JSON.stringify({ club: { ...club, name: '' } }))).toEqual(empty);
    expect(parseSaved(JSON.stringify({ club: { id: 1, name: 'x' } }))).toEqual(empty);
  });
});
