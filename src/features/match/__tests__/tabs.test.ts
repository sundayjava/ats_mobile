import { availableTabs } from '../tabs';

const base = { events: [], lineups: [] };

describe('which tabs a match has', () => {
  it('has Info, Predictions and H2H for any match before kick-off, and nothing more when we hold nothing on it', () => {
    expect(availableTabs(base, 'NS', false, false)).toEqual(['info', 'predictions', 'lineups', 'h2h']);
    expect(availableTabs(undefined, undefined, false, false)).toEqual(['info', 'lineups', 'h2h']);
  });

  it('adds predictions, injuries, table and head to head in a featured competition before kick-off', () => {
    expect(availableTabs(base, 'NS', false, true)).toEqual(['info', 'predictions', 'lineups', 'injuries', 'table', 'h2h']);
  });

  it('drops predictions once the match has started, and shows what has arrived', () => {
    const live = { events: [{} as never], lineups: [{} as never, {} as never] };
    expect(availableTabs(live, '2H', true, true)).toEqual(['info', 'summary', 'stats', 'lineups', 'injuries', 'table', 'h2h']);
  });

  it('always offers line-ups, with one squad or none', () => {
    expect(availableTabs({ ...base, lineups: [{} as never] }, 'FT', false, false)).toEqual(['info', 'lineups', 'h2h']);
  });

  it('adds Highlights after the summary only once the match has a highlight video', () => {
    const played = { events: [{} as never], lineups: [] };
    expect(availableTabs(played, 'FT', true, false, false)).toEqual(['info', 'summary', 'stats', 'lineups', 'h2h']);
    expect(availableTabs(played, 'FT', true, false, true)).toEqual(['info', 'summary', 'highlights', 'stats', 'lineups', 'h2h']);
  });
});
