import { isNightHour } from '../night';

describe('isNightHour', () => {
  it('is dark from 7pm until 6am and light in between', () => {
    expect([0, 3, 5, 19, 22, 23].every(isNightHour)).toBe(true);
    expect([6, 9, 12, 15, 18].some(isNightHour)).toBe(false);
  });
});
