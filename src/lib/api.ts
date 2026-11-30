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

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown; headers?: Record<string, string>; signal?: AbortSignal } = {},
): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  options.signal?.addEventListener('abort', () => controller.abort());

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
    throw new ApiError('Could not reach the server', 0);
  } finally {
    clearTimeout(timer);
  }
}
