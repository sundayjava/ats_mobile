import { authed, loginWithGoogle } from '../api';
import { looksLikeNickname } from '../nickname';
import { readTokens, saveTokens } from '../tokens';

// The phone's secure storage, in memory.
const mockVault = new Map<string, string>();
jest.mock('expo-secure-store', () => ({
  getItemAsync: async (key: string) => mockVault.get(key) ?? null,
  setItemAsync: async (key: string, value: string) => void mockVault.set(key, value),
  deleteItemAsync: async (key: string) => void mockVault.delete(key),
}));

const reply = (status: number, body: unknown) => Promise.resolve({ ok: status >= 200 && status < 300, status, json: async () => body } as Response);
const ok = (data: unknown) => reply(200, { success: true, data });
const refused = (status: number, message = 'no') => reply(status, { success: false, message });

const authHeader = (call: unknown[]) => ((call[1] as RequestInit).headers as Record<string, string>).Authorization;

describe('the nickname shape', () => {
  it('matches the server: 3 to 20 letters, digits, dot, dash, underscore, starting with a letter or digit', () => {
    expect(looksLikeNickname('Sam_99')).toBe(true);
    expect(looksLikeNickname('ab')).toBe(false);
    expect(looksLikeNickname('x'.repeat(21))).toBe(false);
    expect(looksLikeNickname('_sam')).toBe(false);
    expect(looksLikeNickname('sam smith')).toBe(false);
  });
});

describe('the game account calls', () => {
  beforeEach(() => mockVault.clear());
  afterEach(() => jest.restoreAllMocks());

  it('keeps the tokens a Google sign-in returns, and the person who signed in', async () => {
    jest.spyOn(globalThis, 'fetch').mockImplementation(() =>
      ok({ accessToken: 'a1', refreshToken: 'r1', user: { id: 'u', firstName: 'Sam', email: 's@x.test', avatar: null }, profile: null }),
    );
    const result = await loginWithGoogle('google-id-token');
    expect(result.profile).toBeNull();
    expect(await readTokens()).toEqual({ accessToken: 'a1', refreshToken: 'r1' });
  });

  it('sends the access token as a Bearer header', async () => {
    await saveTokens({ accessToken: 'a1', refreshToken: 'r1' });
    const spy = jest.spyOn(globalThis, 'fetch').mockImplementation(() => ok({ fine: true }));
    await authed('/game/me');
    expect(authHeader(spy.mock.calls[0]!)).toBe('Bearer a1');
  });

  it('is not signed in without tokens, and asks the server nothing', async () => {
    const spy = jest.spyOn(globalThis, 'fetch');
    await expect(authed('/game/me')).rejects.toMatchObject({ status: 401 });
    expect(spy).not.toHaveBeenCalled();
  });

  it('refreshes once when the access token has run out, then repeats the call with the new one', async () => {
    await saveTokens({ accessToken: 'old', refreshToken: 'r1' });
    const spy = jest.spyOn(globalThis, 'fetch').mockImplementation((url) => {
      const path = String(url);
      if (path.endsWith('/game/auth/refresh')) return ok({ accessToken: 'new', refreshToken: 'r2' });
      return Promise.resolve(undefined as never);
    });
    spy.mockImplementationOnce(() => refused(401, 'Invalid access token.'));
    spy.mockImplementationOnce(() => ok({ accessToken: 'new', refreshToken: 'r2' }));
    spy.mockImplementationOnce(() => ok({ fine: true }));

    await expect(authed('/game/me')).resolves.toEqual({ fine: true });
    expect(authHeader(spy.mock.calls[2]!)).toBe('Bearer new');
    expect(await readTokens()).toEqual({ accessToken: 'new', refreshToken: 'r2' });
  });

  it('signs the person out when the server refuses the refresh', async () => {
    await saveTokens({ accessToken: 'old', refreshToken: 'dead' });
    const spy = jest.spyOn(globalThis, 'fetch');
    spy.mockImplementationOnce(() => refused(401, 'Invalid access token.'));
    spy.mockImplementationOnce(() => refused(400, 'Refresh token not found.'));
    await expect(authed('/game/me')).rejects.toMatchObject({ status: 401 });
    expect(await readTokens()).toBeNull();
  });

  it('keeps the person signed in when the refresh fails only because the phone is offline', async () => {
    await saveTokens({ accessToken: 'old', refreshToken: 'r1' });
    const spy = jest.spyOn(globalThis, 'fetch');
    spy.mockImplementationOnce(() => refused(401));
    spy.mockRejectedValueOnce(new TypeError('Network request failed'));
    await expect(authed('/game/me')).rejects.toBeTruthy();
    expect(await readTokens()).toEqual({ accessToken: 'old', refreshToken: 'r1' });
  });

  it('shares one refresh between two calls that both find the token stale', async () => {
    await saveTokens({ accessToken: 'old', refreshToken: 'r1' });
    let refreshes = 0;
    jest.spyOn(globalThis, 'fetch').mockImplementation((url, init) => {
      const path = String(url);
      if (path.endsWith('/game/auth/refresh')) {
        refreshes += 1;
        return ok({ accessToken: 'new', refreshToken: 'r2' });
      }
      const auth = ((init as RequestInit).headers as Record<string, string>).Authorization;
      return auth === 'Bearer new' ? ok({ fine: true }) : refused(401, 'expired');
    });
    await Promise.all([authed('/game/me'), authed('/game/me')]);
    expect(refreshes).toBe(1);
  });
});
