import { CHANNEL_IDS, CHANNELS } from '../channels';

describe('notification channels', () => {
  it('has a channel per kind of alert, each id unique', () => {
    expect(new Set(CHANNEL_IDS).size).toBe(CHANNEL_IDS.length);
    expect(Object.keys(CHANNELS).sort()).toEqual(
      ['cards', 'general', 'goalUpdates', 'goals', 'lineups', 'matchStatus', 'news', 'subs', 'yellows'],
    );
  });

  it('versions every id, because Android never lets a channel change its sound afterwards', () => {
    for (const id of CHANNEL_IDS) expect(id).toMatch(/_v\d+$/);
  });

  it('keeps each channel\'s key matching its entry, so its name is found in the translations', () => {
    for (const [key, spec] of Object.entries(CHANNELS)) expect(spec.key).toBe(key);
  });
});
