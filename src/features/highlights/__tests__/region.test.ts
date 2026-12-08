import { playableIn } from '../region';

describe('where a highlight can play', () => {
  it('plays everywhere when nothing limits it, or when the country is not known', () => {
    expect(playableIn({ regions: null }, 'NG')).toBe(true);
    expect(playableIn({}, 'NG')).toBe(true);
    expect(playableIn({ regions: { allowed: ['IT'] } }, null)).toBe(true);
  });

  it('plays only in the allowed countries when it has an allowed list', () => {
    expect(playableIn({ regions: { allowed: ['IT'] } }, 'IT')).toBe(true);
    expect(playableIn({ regions: { allowed: ['IT'] } }, 'NG')).toBe(false);
  });

  it('plays everywhere except the blocked countries when it has a blocked list', () => {
    expect(playableIn({ regions: { blocked: ['DE', 'AT'] } }, 'NG')).toBe(true);
    expect(playableIn({ regions: { blocked: ['DE', 'AT'] } }, 'DE')).toBe(false);
  });
});
