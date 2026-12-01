import { DEFAULT_TABLE_LEAGUE, isTableLeague, TABLE_LEAGUES } from '../leagues';
import { formResults, legend, zoneKind } from '../zones';

describe('which competitions have a table', () => {
  it('lists each once, the Premier League first, and every one has what a chip needs', () => {
    expect(new Set(TABLE_LEAGUES.map((l) => l.id)).size).toBe(TABLE_LEAGUES.length);
    expect(DEFAULT_TABLE_LEAGUE).toBe(39);
    for (const l of TABLE_LEAGUES) {
      expect(l.name.length).toBeGreaterThan(0);
      expect(l.short.length).toBeGreaterThan(0);
    }
  });

  it('only accepts a listed competition when reading a saved choice', () => {
    expect(isTableLeague(140)).toBe(true);
    expect(isTableLeague(999999)).toBe(false);
    expect(isTableLeague('39')).toBe(false);
    expect(isTableLeague(null)).toBe(false);
  });
});

describe('what a position means', () => {
  it('reads the provider\'s words', () => {
    expect(zoneKind('Promotion - Champions League (Group Stage: )')).toBe('champions');
    expect(zoneKind('Promotion - Europa League (Group Stage: )')).toBe('europa');
    expect(zoneKind('Promotion - Europa Conference League (Qualification: )')).toBe('conference');
    expect(zoneKind('Relegation - Championship')).toBe('relegation');
    expect(zoneKind('Relegation Play-offs')).toBe('playoff');
    expect(zoneKind('Promotion Play-off')).toBe('playoff');
    expect(zoneKind('Promotion')).toBe('promotion');
    expect(zoneKind('Something new')).toBe('other');
  });

  it('colours nothing mid-table', () => {
    expect(zoneKind(null)).toBeNull();
    expect(zoneKind('')).toBeNull();
  });

  it('builds a legend of each zone once, in the order they first appear', () => {
    const rows = [
      { zone: 'Promotion - Champions League (Group Stage: )' },
      { zone: 'Promotion - Champions League (Group Stage: )' },
      { zone: 'Promotion - Europa League (Group Stage: )' },
      { zone: null },
      { zone: 'Relegation - Championship' },
    ];
    expect(legend(rows).map((l) => l.kind)).toEqual(['champions', 'europa', 'relegation']);
    expect(legend([{ zone: null }])).toEqual([]);
  });
});

describe('the last results', () => {
  it('keeps the latest five, oldest first', () => {
    expect(formResults('WWDLWLW')).toEqual(['D', 'L', 'W', 'L', 'W']);
    expect(formResults('WD')).toEqual(['W', 'D']);
  });

  it('ignores anything that is not a result, and copes with nothing', () => {
    expect(formResults('w-d x l')).toEqual(['W', 'D', 'L']);
    expect(formResults('')).toEqual([]);
    expect(formResults(null)).toEqual([]);
    expect(formResults(undefined)).toEqual([]);
  });
});
