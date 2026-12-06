import type { StandingsGroup } from '@/features/tables/types';

import { clubsOf, matching, padToRows } from '../clubs';

const row = (id: number, name: string) => ({
  rank: 1, team: { id, name }, played: 0, win: 0, draw: 0, lose: 0, goalsFor: 0, goalsAgainst: 0, goalDiff: 0, points: 0, form: '', zone: null,
});
const group = (...rows: ReturnType<typeof row>[]): StandingsGroup => ({ name: 'A', rows });

describe('the clubs of a competition', () => {
  it('lists each club once, A to Z', () => {
    const clubs = clubsOf([group(row(2, 'Chelsea'), row(1, 'Arsenal')), group(row(2, 'Chelsea'), row(3, 'Brighton'))]);
    expect(clubs.map((c) => c.name)).toEqual(['Arsenal', 'Brighton', 'Chelsea']);
  });

  it('is empty before the table has loaded', () => {
    expect(clubsOf(undefined)).toEqual([]);
    expect(clubsOf([])).toEqual([]);
  });
});

describe('filtering clubs by what is typed', () => {
  const clubs = [{ id: 1, name: 'Atlético Madrid' }, { id: 2, name: 'Real Madrid' }, { id: 3, name: 'Barcelona' }];

  it('ignores case and accents', () => {
    expect(matching(clubs, 'atletico').map((c) => c.id)).toEqual([1]);
    expect(matching(clubs, 'MADRID').map((c) => c.id)).toEqual([1, 2]);
  });

  it('shows everyone for an empty box', () => {
    expect(matching(clubs, '   ')).toHaveLength(3);
  });

  it('shows nobody for a name that is not there', () => {
    expect(matching(clubs, 'zzz')).toEqual([]);
  });
});

describe('padding the grid', () => {
  it('fills the last row so its tiles stay the same size', () => {
    expect(padToRows([1, 2, 3, 4], 3)).toEqual([1, 2, 3, 4, null, null]);
    expect(padToRows([1, 2, 3], 3)).toEqual([1, 2, 3]);
    expect(padToRows([], 3)).toEqual([]);
  });
});
