import { retryDelayMs } from '../retry';

describe('asking for a banner again after a failure', () => {
  it('waits longer each time', () => {
    expect([0, 1, 2, 3].map(retryDelayMs)).toEqual([15_000, 30_000, 60_000, 120_000]);
  });

  it('gives up after a few tries', () => {
    expect(retryDelayMs(4)).toBeNull();
    expect(retryDelayMs(50)).toBeNull();
  });
});
