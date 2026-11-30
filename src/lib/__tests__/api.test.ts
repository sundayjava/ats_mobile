import { api, ApiError } from '../api';

const respond = (status: number, body: unknown) =>
  Promise.resolve({ ok: status >= 200 && status < 300, status, json: async () => body } as Response);

describe('talking to the backend', () => {
  afterEach(() => jest.restoreAllMocks());

  it('unwraps the data of a good answer', async () => {
    jest.spyOn(globalThis, 'fetch').mockImplementation(() => respond(200, { success: true, data: [1, 2] }));
    await expect(api('/x')).resolves.toEqual([1, 2]);
  });

  it('reports the server\'s message and status for a refusal', async () => {
    jest.spyOn(globalThis, 'fetch').mockImplementation(() => respond(403, { success: false, message: 'Device secret does not match.' }));
    await expect(api('/x')).rejects.toMatchObject({ message: 'Device secret does not match.', status: 403 });
  });

  it('treats an answer that is not JSON as a failure, not a crash', async () => {
    jest.spyOn(globalThis, 'fetch').mockImplementation(() =>
      Promise.resolve({ ok: false, status: 502, json: async () => { throw new Error('html'); } } as unknown as Response),
    );
    await expect(api('/x')).rejects.toBeInstanceOf(ApiError);
  });

  it('calls an unreachable server a network error, which is worth a retry', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Network request failed'));
    const error = await api('/x').catch((e: ApiError) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).isNetwork).toBe(true);
  });

  it('sends a JSON body with the right header, and extra headers', async () => {
    const spy = jest.spyOn(globalThis, 'fetch').mockImplementation(() => respond(200, { success: true, data: null }));
    await api('/x', { method: 'PUT', body: { a: 1 }, headers: { 'x-device-secret': 's' } });
    const [, init] = spy.mock.calls[0]!;
    expect(init?.method).toBe('PUT');
    expect(init?.body).toBe('{"a":1}');
    expect((init?.headers as Record<string, string>)['Content-Type']).toBe('application/json');
    expect((init?.headers as Record<string, string>)['x-device-secret']).toBe('s');
  });
});

describe('when the connection drops', () => {
  afterEach(() => jest.restoreAllMocks());

  it('says what really happened, for a developer', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Network request failed'));
    const error = (await api('/x').catch((e: ApiError) => e)) as ApiError;
    expect(error.message).toBe('Could not reach the server');
    expect(error.detail).toMatch(/TypeError: Network request failed after \d+ ms/);
    expect(error.detail).toContain('/x');
  });

  it('tries again after a connection failure when asked, and then succeeds', async () => {
    const spy = jest
      .spyOn(globalThis, 'fetch')
      .mockRejectedValueOnce(new TypeError('Network request failed'))
      .mockImplementation(() => respond(200, { success: true, data: 'ok' }));
    jest.useFakeTimers();
    const pending = api('/x', { retries: 2 });
    await jest.advanceTimersByTimeAsync(1_500);
    await expect(pending).resolves.toBe('ok');
    expect(spy).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });

  it('does not retry when the server answered with an error: that answer will not change', async () => {
    const spy = jest.spyOn(globalThis, 'fetch').mockImplementation(() => respond(403, { success: false, message: 'no' }));
    await expect(api('/x', { retries: 3 })).rejects.toMatchObject({ status: 403 });
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('gives up after the retries are used', async () => {
    const spy = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Network request failed'));
    jest.useFakeTimers();
    const pending = api('/x', { retries: 1 }).catch((e: ApiError) => e);
    await jest.advanceTimersByTimeAsync(2_000);
    expect(((await pending) as ApiError).isNetwork).toBe(true);
    expect(spy).toHaveBeenCalledTimes(2);
    jest.useRealTimers();
  });
});
