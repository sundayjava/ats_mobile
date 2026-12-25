import { waitForPayment } from '../ad-poll';

const noWait = { sleep: () => Promise.resolve() };

describe('waitForPayment', () => {
  it('returns as soon as the ticket is paid', async () => {
    const answers = ['PENDING', 'PENDING', 'PAID'] as const;
    let i = 0;
    expect(await waitForPayment(() => Promise.resolve(answers[i++]), noWait)).toBe('PAID');
    expect(i).toBe(3);
  });

  it('reports a refused ticket', async () => {
    expect(await waitForPayment(() => Promise.resolve('REFUSED'), noWait)).toBe('REFUSED');
  });

  it('keeps asking through a failed request, and gives up as pending', async () => {
    let calls = 0;
    const status = await waitForPayment(
      () => {
        calls++;
        return calls === 1 ? Promise.reject(new Error('offline')) : Promise.resolve('PENDING');
      },
      { ...noWait, tries: 4 },
    );
    expect(status).toBe('PENDING');
    expect(calls).toBe(4);
  });
});
