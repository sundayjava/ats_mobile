import { absenceDays, displayName, duration, groupTrophies, seasonLabel, statGroups } from '../format';
import type { StatLine } from '../types';

const line = (over: Partial<StatLine>): StatLine => ({
  league: { id: 39, name: 'PL', country: 'England' }, team: { id: 42, name: 'Arsenal' },
  appearances: null, lineups: null, minutes: null, position: null, rating: null, goals: null, assists: null, conceded: null, saves: null,
  shots: null, shotsOn: null, passes: null, keyPasses: null, passAccuracy: null, tackles: null, interceptions: null, blocks: null,
  duelsTotal: null, duelsWon: null, dribblesTried: null, dribblesWon: null, foulsDrawn: null, foulsCommitted: null,
  yellow: null, yellowRed: null, red: null, penaltiesScored: null, penaltiesMissed: null, ...over,
});

describe('player format', () => {
  it('labels seasons and lengths', () => {
    expect(seasonLabel(2025)).toBe('2025/26');
    expect(absenceDays({ type: 'x', start: '2024-03-01', end: '2024-03-01' })).toBe(1);
    expect(absenceDays({ type: 'x', start: '2024-03-01', end: null })).toBeNull();
    expect(duration(1)).toBe('1 day');
    expect(duration(21)).toBe('3 weeks');
    expect(duration(90)).toBe('3 months');
  });

  it('expands an initial only when the first name matches', () => {
    expect(displayName('B. Saka', 'Bukayo Ayoyinka')).toBe('Bukayo Saka');
    expect(displayName('B. Saka', 'Thomas')).toBe('B. Saka');
    expect(displayName('Neymar', null)).toBe('Neymar');
  });

  it('leaves out empty stat rows and groups', () => {
    const groups = statGroups(line({ appearances: 30, goals: 12, rating: '7.3' }));
    expect(groups.map((g) => g.key)).toEqual(['appearances', 'attacking']);
    expect(groups[0]!.items).toEqual([['played', '30'], ['rating', '7.30']]);
    expect(statGroups(line({ saves: 0 }))).toEqual([]);
  });

  it('groups honours: wins first, then places in order, seasons newest first', () => {
    const g = groupTrophies([
      { league: 'FA Cup', country: 'England', season: '2020', place: 'Winner' },
      { league: 'FA Cup', country: 'England', season: '2024', place: 'Winner' },
      { league: 'UCL', country: 'World', season: '2023', place: '2nd Place' },
      { league: 'Odd', country: '', season: '2019', place: 'Special' },
    ]);
    expect(g.map((x) => x.place)).toEqual(['Winner', '2nd Place', 'Special']);
    expect(g[0]!.competitions[0]!.seasons).toEqual(['2024', '2020']);
    expect(g[0]!.count).toBe(2);
  });
});
