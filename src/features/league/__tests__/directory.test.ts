jest.mock('@/lib/api', () => ({ api: jest.fn() }));

import { directorySubtitle, uniqueCompetitions } from '../useDirectory';

const c = (id: number) => ({ id, name: `C${id}`, type: 'league' as const, country: 'X' });

describe('competition directory', () => {
  it('says where a competition is, and that it is a cup', () => {
    expect(directorySubtitle({ country: 'Brazil', type: 'league' })).toBe('Brazil');
    expect(directorySubtitle({ country: 'World', type: 'cup' })).toBe('International · Cup');
  });
  it('lists a competition once even if two pages both carried it', () => {
    const pages = [{ items: [c(1), c(2)], total: 4, nextOffset: 30 }, { items: [c(2), c(3)], total: 4, nextOffset: null }];
    expect(uniqueCompetitions(pages).map((x) => x.id)).toEqual([1, 2, 3]);
  });
});
