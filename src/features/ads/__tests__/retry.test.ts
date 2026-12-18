import { retryDelayMs } from '../retry';

describe('asking for a banner again after a failure', () => {
  it('waits longer each time', () => {
    expect([0, 1, 2, 3].map(retryDelayMs)).toEqual([15_000, 30_000, 60_000, 120_000]);
  });

  it('then keeps asking, every five minutes', () => {
    expect(retryDelayMs(4)).toBe(300_000);
    expect(retryDelayMs(50)).toBe(300_000);
  });
});
