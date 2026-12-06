import { cleanClubs, MAX_FOLLOWED, parseSaved, useClub } from '../store';

const club = (id: number, name = `Club ${id}`) => ({ id, name, league: { id: 39, name: 'Premier League', country: 'England' } });

describe('reading the saved clubs back', () => {
  it('reads a good list, keeping its order', () => {
    expect(parseSaved(JSON.stringify({ clubs: [club(1), club(2)], skipped: false }))).toEqual({ clubs: [club(1), club(2)], skipped: false });
    expect(parseSaved(JSON.stringify({ clubs: [], skipped: true }))).toEqual({ clubs: [], skipped: true });
  });

  it('carries over the single club an earlier version saved', () => {
    expect(parseSaved(JSON.stringify({ club: club(42, 'Arsenal'), skipped: false }))).toEqual({ clubs: [club(42, 'Arsenal')], skipped: false });
    expect(parseSaved(JSON.stringify({ club: null, skipped: true }))).toEqual({ clubs: [], skipped: true });
  });

  it('treats nothing, rubbish and damaged data as "nothing saved"', () => {
    const empty = { clubs: [], skipped: false };
    expect(parseSaved(null)).toEqual(empty);
    expect(parseSaved('not json')).toEqual(empty);
    expect(parseSaved('{"clubs":"x"}')).toEqual(empty);
    expect(parseSaved('{"club":{"id":-1,"name":"x"}}')).toEqual(empty);
  });

  it('drops a damaged club but keeps the good ones', () => {
    expect(cleanClubs([club(1), { id: 'abc' }, null, { ...club(3), name: '' }, club(4)])).toEqual([club(1), club(4)]);
  });

  it('follows each club once, and no more than the limit, keeping the first ones', () => {
    expect(cleanClubs([club(1), club(1), club(2)]).map((c) => c.id)).toEqual([1, 2]);
    const many = Array.from({ length: 25 }, (_, i) => club(i + 1));
    const kept = cleanClubs(many);
    expect(kept).toHaveLength(MAX_FOLLOWED);
    expect(kept[0]!.id).toBe(1);
    expect(MAX_FOLLOWED).toBe(10);
  });
});

describe('changing who is followed', () => {
  beforeEach(() => useClub.setState({ clubs: [], skipped: false, ready: true }));

  it('replaces the whole list, the first being your club', () => {
    useClub.getState().setClubs([club(1), club(2), club(3)]);
    expect(useClub.getState().clubs.map((c) => c.id)).toEqual([1, 2, 3]);
  });

  it('unfollows one and keeps the rest in order', () => {
    useClub.getState().setClubs([club(1), club(2), club(3)]);
    useClub.getState().unfollow(2);
    expect(useClub.getState().clubs.map((c) => c.id)).toEqual([1, 3]);
  });

  it('makes a followed club your club, without losing the others', () => {
    useClub.getState().setClubs([club(1), club(2), club(3)]);
    useClub.getState().makePrimary(3);
    expect(useClub.getState().clubs.map((c) => c.id)).toEqual([3, 1, 2]);
    useClub.getState().makePrimary(99); // not followed: nothing changes
    expect(useClub.getState().clubs.map((c) => c.id)).toEqual([3, 1, 2]);
  });

  it('remembers a skip, and following something clears it', () => {
    useClub.getState().skip();
    expect(useClub.getState().skipped).toBe(true);
    useClub.getState().setClubs([club(1)]);
    expect(useClub.getState().skipped).toBe(false);
  });

  it('follows one more club at the end, once, and refuses past the limit', () => {
    useClub.getState().setClubs([club(1)]);
    expect(useClub.getState().follow(club(2))).toBe(true);
    expect(useClub.getState().follow(club(2))).toBe(true);
    expect(useClub.getState().clubs.map((c) => c.id)).toEqual([1, 2]);

    useClub.getState().setClubs(Array.from({ length: MAX_FOLLOWED }, (_, i) => club(i + 1)));
    expect(useClub.getState().follow(club(99))).toBe(false);
    expect(useClub.getState().clubs).toHaveLength(MAX_FOLLOWED);
  });
});
