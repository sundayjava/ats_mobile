import { API_URL } from '@/config/env';

/**
 * The one way the app talks to the backend.
 *
 * Every call has a deadline (a phone on a bad connection must show an error,
 * not spin forever), unwraps the server's `{ success, data }` envelope, and
 * turns any failure into an `ApiError` the screens can tell apart: a network
 * problem is worth a "try again", a 4xx is not.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** What actually happened, for a developer: the underlying error and how long it took. Never shown to readers. */
    readonly detail?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }

  /** The phone couldn't reach the server at all, or it timed out. */
  get isNetwork() {
    return this.status === 0;
  }
}

const TIMEOUT_MS = 15_000;

interface Envelope<T> {
  success: boolean;
  message?: string;
  data: T;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

interface Options {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
  /**
   * How many more times to try after a CONNECTION failure (not after the server
   * answered with an error: that answer won't change). Only for calls that are
   * safe to repeat, which is every one that states how things are now.
   */
  retries?: number;
}

async function once<T>(path: string, options: Options): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  // The caller's own cancel (a screen left behind) stops this request too. An already-cancelled one must not start at all,
  // and the listener is removed when the request ends, so retries do not pile listeners onto one signal.
  const cancel = () => controller.abort();
  if (options.signal?.aborted) cancel();
  else options.signal?.addEventListener('abort', cancel, { once: true });
  const started = Date.now();

  try {
    const response = await fetch(`${API_URL}${path}`, {
      method: options.method ?? 'GET',
      headers: {
        Accept: 'application/json',
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...options.headers,
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });

    let payload: Envelope<T> | null = null;
    try {
      payload = (await response.json()) as Envelope<T>;
    } catch {
      // Not JSON (a gateway error page): handled by the status below.
    }

    if (!response.ok || !payload?.success) {
      throw new ApiError(payload?.message ?? `Request failed (${response.status})`, response.status);
    }
    return payload.data;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const took = Date.now() - started;
    const why = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    throw new ApiError(
      'Could not reach the server',
      0,
      `${why} after ${took} ms${took >= TIMEOUT_MS ? ' (timed out)' : ''} · ${API_URL}${path}`,
    );
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener('abort', cancel);
  }
}

export async function api<T>(path: string, options: Options = {}): Promise<T> {
  const attempts = (options.retries ?? 0) + 1;
  for (let attempt = 1; ; attempt++) {
    try {
      return await once<T>(path, options);
    } catch (error) {
      const connection = error instanceof ApiError && error.isNetwork;
      if (!connection || attempt >= attempts || options.signal?.aborted) throw error;
      // A little longer each time: a mobile connection that dropped usually comes back in seconds.
      await wait(1_000 * attempt);
    }
  }
}
