type Status = 'PENDING' | 'PAID' | 'REFUSED';

/**
 * After an ad, Google tells our server the video was watched a few seconds later. This asks until the ticket is settled, and
 * gives up (returning 'PENDING') after about half a minute: the reward is still paid whenever the server hears, and shows on
 * the next visit.
 */
export async function waitForPayment(
  getStatus: () => Promise<Status>,
  {
    tries = 20,
    delayMs = 1500,
    sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)),
  }: { tries?: number; delayMs?: number; sleep?: (ms: number) => Promise<void> } = {},
): Promise<Status> {
  for (let i = 0; i < tries; i++) {
    try {
      const status = await getStatus();
      if (status !== 'PENDING') return status;
    } catch {
      // A moment without signal: ask again.
    }
    await sleep(delayMs);
  }
  return 'PENDING';
}
