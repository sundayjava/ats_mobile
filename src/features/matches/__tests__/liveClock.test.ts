import { ClockAnchors, countMinute, MAX_COUNTED_MS } from '../liveClock';
import { statusLabel } from '../status';
import type { Fixture } from '../types';

const MIN = 60_000;

describe('counting the clock between updates', () => {
  it('adds the whole minutes since the last report', () => {
    expect(countMinute({ status: '2H', reportedElapsed: 70, ageMs: 0 }).value).toBe(70);
    expect(countMinute({ status: '2H', reportedElapsed: 70, ageMs: 59_000 }).value).toBe(70);
    expect(countMinute({ status: '2H', reportedElapsed: 70, ageMs: 3 * MIN + 5_000 }).value).toBe(73);
  });

  it('stops at the end of the period: stoppage is reported, never guessed', () => {
    expect(countMinute({ status: '1H', reportedElapsed: 44, ageMs: 5 * MIN }).value).toBe(45);
    expect(countMinute({ status: '2H', reportedElapsed: 89, ageMs: 9 * MIN }).value).toBe(90);
  });

  it('never goes below what the provider says', () => {
    expect(countMinute({ status: '2H', reportedElapsed: 97, ageMs: 0 }).value).toBe(97);
  });

  it('believes at most ten minutes of counting', () => {
    expect(countMinute({ status: 'ET', reportedElapsed: 91, ageMs: 60 * MIN }).value).toBe(91 + MAX_COUNTED_MS / MIN);
  });

  it('calls a match stale once it should have ended', () => {
    // Anchored at 88': at most 90 + 15 - 88 = 17 minutes can remain.
    expect(countMinute({ status: '2H', reportedElapsed: 88, ageMs: 16 * MIN }).stale).toBe(false);
    expect(countMinute({ status: '2H', reportedElapsed: 88, ageMs: 18 * MIN }).stale).toBe(true);
  });
});

describe('anchors', () => {
  it('start a report once, and a newer report starts again', () => {
    const a = new ClockAnchors();
    expect(a.anchorAt(1, '2H|70|null', 1000)).toBe(1000);
    expect(a.anchorAt(1, '2H|70|null', 5000)).toBe(1000);
    expect(a.anchorAt(1, '2H|72|null', 9000)).toBe(9000);
    expect(a.anchorAt(2, '2H|70|null', 7000)).toBe(7000);
  });
});

describe('the minute on a match row', () => {
  const fx = (status: Fixture['status']): Fixture =>
    ({ id: 1, date: '2026-01-01T12:00:00Z', status, league: { id: 39, name: 'L', country: 'C' }, home: { id: 1, name: 'A' }, away: { id: 2, name: 'B' }, goals: { home: 0, away: 0 } }) as Fixture;
  const time = () => '12:00';

  it('shows the counted minute while no stoppage is reported', () => {
    expect(statusLabel(fx({ short: '2H', elapsed: 70, extra: null }), time, 73).text).toBe("73'");
  });
  it('shows reported stoppage as reported, never a counted one', () => {
    expect(statusLabel(fx({ short: '2H', elapsed: 90, extra: 3 }), time, 90).text).toBe("90+3'");
  });
  it('is the reported minute when nothing was counted', () => {
    expect(statusLabel(fx({ short: '2H', elapsed: 70, extra: null }), time).text).toBe("70'");
  });
});
