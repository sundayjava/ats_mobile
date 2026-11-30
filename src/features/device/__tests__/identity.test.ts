import { isInstallId, isSecret, toHex } from '../identity';

describe('this install\'s identity', () => {
  it('writes bytes as hex, two digits each', () => {
    expect(toHex(new Uint8Array([0, 1, 15, 16, 255]))).toBe('00010f10ff');
    expect(toHex(new Uint8Array(32))).toHaveLength(64);
  });

  it('only accepts what the backend accepts: a UUID and 64 hex characters', () => {
    expect(isInstallId('05e997fa-5013-4f4a-af00-c98b7f12851a')).toBe(true);
    expect(isInstallId('nope')).toBe(false);
    expect(isInstallId(null)).toBe(false);
    expect(isSecret('a'.repeat(64))).toBe(true);
    expect(isSecret('a'.repeat(63))).toBe(false);
    expect(isSecret('g'.repeat(64))).toBe(false);
  });
});
