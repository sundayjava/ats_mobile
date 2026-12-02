import { availableTabs } from '../tabs';

const base = { events: [], lineups: [] };

describe('which tabs a match has', () => {
  it('is only Info for a match we hold nothing on', () => {
    expect(availableTabs(base, 'NS', false, false)).toEqual(['info']);
    expect(availableTabs(undefined, undefined, false, false)).toEqual(['info']);
  });

  it('adds predictions, injuries, table and head to head in a featured competition before kick-off', () => {
    expect(availableTabs(base, 'NS', false, true)).toEqual(['info', 'predictions', 'injuries', 'table', 'h2h']);
  });

  it('drops predictions once the match has started, and shows what has arrived', () => {
    const live = { events: [{} as never], lineups: [{} as never, {} as never] };
    expect(availableTabs(live, '2H', true, true)).toEqual(['info', 'summary', 'stats', 'lineups', 'injuries', 'table', 'h2h']);
  });

  it('needs both squads for line-ups', () => {
    expect(availableTabs({ ...base, lineups: [{} as never] }, 'FT', false, false)).toEqual(['info']);
  });
});
