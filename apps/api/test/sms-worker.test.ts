import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { SmsProvider } from '../src/sms/providers';
import { queueSms, startSmsWorker } from '../src/sms/queue';
import { startTestApp, type TestApp } from './helpers';

/**
 * The worker must leave the database alone while the API is idle: a managed database that
 * scales to zero (Neon's free plan) would otherwise stay awake around the clock.
 */
describe('SMS worker', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await startTestApp();
  });
  afterAll(async () => {
    await t.close();
  });

  it('sends what is waiting, then makes no queries while idle until woken', async () => {
    const sent: string[] = [];
    const provider: SmsProvider = {
      name: 'console',
      async send({ to, body }) {
        sent.push(`${to}: ${body}`);
        return { providerMsgId: `w-${sent.length}` };
      },
    };
    const queue = (phone: string) =>
      queueSms(t.db, { orgId: t.orgId, phone, body: 'Test', provider: 'console' });

    await queue('+639170000901'); // left from "before a restart"
    const selects = vi.spyOn(t.db, 'select');
    const worker = startSmsWorker(t.db, [provider], { intervalMs: 20, isBusy: () => false });
    try {
      // The startup check sends what was waiting.
      await vi.waitFor(() => expect(sent).toHaveLength(1));
      await new Promise((resolve) => setTimeout(resolve, 100));
      const settled = selects.mock.calls.length;

      // Idle: a text queued without wake() is not looked for, and nothing is queried.
      await queue('+639170000902');
      await new Promise((resolve) => setTimeout(resolve, 200));
      expect(sent).toHaveLength(1);
      expect(selects.mock.calls.length).toBe(settled);

      // wake() (e.g. after the nightly demo rebuild) sends it.
      worker.wake();
      await vi.waitFor(() => expect(sent).toHaveLength(2));
    } finally {
      worker.stop();
      selects.mockRestore();
    }
  });

  it('polls while the API is busy', async () => {
    const sent: string[] = [];
    const provider: SmsProvider = {
      name: 'console',
      async send({ to }) {
        sent.push(to);
        return { providerMsgId: `b-${sent.length}` };
      },
    };
    let busy = false;
    const worker = startSmsWorker(t.db, [provider], { intervalMs: 20, isBusy: () => busy });
    try {
      await new Promise((resolve) => setTimeout(resolve, 100)); // startup check: nothing waiting
      busy = true;
      await queueSms(t.db, {
        orgId: t.orgId,
        phone: '+639170000903',
        body: 'Busy',
        provider: 'console',
      });
      await vi.waitFor(() => expect(sent).toEqual(['+639170000903']));
    } finally {
      worker.stop();
    }
  });
});
