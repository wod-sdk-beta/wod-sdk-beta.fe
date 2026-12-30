import { afterEach, describe, expect, it, vi } from 'vitest';
import { LatestRevisionQueue, RevisionQueueStatus } from '@src/foundation/sync';

describe('LatestRevisionQueue', () => {
  it('collapses writes queued in flight to the latest snapshot', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    const write = vi.fn(async (value: { revision: number; value: string }) => {
      if (value.value === 'a') await gate;
      return { ...value, revision: value.revision + 1 };
    });
    const statuses: Array<string> = [];
    const queue = new LatestRevisionQueue({
      initialRevision: 3,
      write,
      onStatus: (status) => statuses.push(status),
    });

    queue.push({ revision: 0, value: 'a' });
    queue.push({ revision: 0, value: 'b' });
    queue.push({ revision: 0, value: 'c' });
    release();

    await vi.waitFor(() => expect(statuses.at(-1)).toBe('synced'));
    expect(write.mock.calls.map(([value]) => value)).toEqual([
      { revision: 3, value: 'a' },
      { revision: 4, value: 'c' },
    ]);
  });

  it('retains failed work for retry and classifies conflicts', async () => {
    const conflict = new Error('stale');
    const write = vi.fn().mockRejectedValueOnce(conflict).mockResolvedValueOnce({ revision: 5 });
    const statuses: Array<string> = [];
    const queue = new LatestRevisionQueue({
      initialRevision: 4,
      write,
      isConflict: (error) => error === conflict,
      onStatus: (status) => statuses.push(status),
    });
    queue.push({ revision: 0 });
    await vi.waitFor(() => expect(statuses.at(-1)).toBe('conflict'));
    queue.retry();
    await vi.waitFor(() => expect(statuses.at(-1)).toBe('synced'));
    expect(write).toHaveBeenCalledTimes(2);
  });

  it('sends a snapshot pushed from inside the synced report', async () => {
    const write = vi.fn(async (value: { revision: number; value: string }) => ({
      ...value,
      revision: value.revision + 1,
    }));
    const queue = new LatestRevisionQueue({
      initialRevision: 1,
      write,
      onStatus: (status, detail) => {
        if (status === RevisionQueueStatus.Synced && detail?.revision === 2) queue.push({ revision: 0, value: 'b' });
      },
    });
    queue.push({ revision: 0, value: 'a' });
    await vi.waitFor(() => expect(write).toHaveBeenCalledTimes(2));
    expect(write.mock.calls.map(([value]) => value.value)).toEqual(['a', 'b']);
  });

  it('sends again on a retry made from inside the offline report', async () => {
    const write = vi.fn().mockRejectedValueOnce(new Error('down')).mockResolvedValueOnce({ revision: 5 });
    const statuses: Array<string> = [];
    const queue = new LatestRevisionQueue({
      initialRevision: 4,
      write,
      onStatus: (status) => {
        statuses.push(status);
        if (status === RevisionQueueStatus.Offline) queue.retry();
      },
    });
    queue.push({ revision: 0 });
    await vi.waitFor(() => expect(statuses).toEqual(['saving', 'offline', 'saving', 'synced']));
  });

  it('keeps writing when a status listener throws', async () => {
    const reportError = vi.fn();
    vi.stubGlobal('reportError', reportError);
    const write = vi.fn(async (value: { revision: number }) => ({ revision: value.revision + 1 }));
    const statuses: Array<string> = [];
    const queue = new LatestRevisionQueue({
      initialRevision: 1,
      write,
      onStatus: (status) => {
        statuses.push(status);
        throw new Error('listener');
      },
    });
    queue.push({ revision: 0 });
    await vi.waitFor(() => expect(statuses).toEqual(['saving', 'synced']));
    queue.push({ revision: 0 });
    await vi.waitFor(() => expect(write).toHaveBeenCalledTimes(2));
    expect(reportError).toHaveBeenCalled();
    vi.unstubAllGlobals();
  });

  describe('abort signals', () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    /** Rejects with the signal's reason once it aborts, like a fetch. */
    function hangUntilAborted(_value: unknown, signal: AbortSignal): Promise<{ revision: number }> {
      return new Promise((_resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
      });
    }

    it('sends without AbortSignal.any and AbortSignal.timeout', async () => {
      const original = { any: AbortSignal.any, timeout: AbortSignal.timeout };
      const target = AbortSignal as unknown as Record<string, unknown>;
      target['any'] = undefined;
      target['timeout'] = undefined;
      try {
        const statuses: Array<string> = [];
        const write = vi.fn(async (value: { revision: number }) => ({ revision: value.revision + 1 }));
        const queue = new LatestRevisionQueue({
          initialRevision: 1,
          write,
          onStatus: (status) => statuses.push(status),
        });
        queue.push({ revision: 0 });
        await vi.waitFor(() => expect(statuses.at(-1)).toBe('synced'));
        expect(statuses).not.toContain('offline');
        expect(write).toHaveBeenCalledTimes(1);
      } finally {
        target['any'] = original.any;
        target['timeout'] = original.timeout;
      }
    });

    it('aborts a send after timeoutMs', async () => {
      vi.useFakeTimers();
      const statuses: Array<string> = [];
      let failure: Error | undefined;
      const queue = new LatestRevisionQueue({
        initialRevision: 1,
        timeoutMs: 100,
        write: hangUntilAborted,
        onStatus: (status, detail) => {
          statuses.push(status);
          failure = detail?.error ?? failure;
        },
      });
      queue.push({ revision: 0 });
      await vi.advanceTimersByTimeAsync(99);
      expect(statuses).toEqual(['saving']);
      await vi.advanceTimersByTimeAsync(1);
      expect(statuses.at(-1)).toBe('offline');
      expect(failure).toBeInstanceOf(DOMException);
      expect(failure?.name).toBe('TimeoutError');
    });

    it('waits 15 seconds by default', async () => {
      vi.useFakeTimers();
      const statuses: Array<string> = [];
      const queue = new LatestRevisionQueue({
        initialRevision: 1,
        write: hangUntilAborted,
        onStatus: (status) => statuses.push(status),
      });
      queue.push({ revision: 0 });
      await vi.advanceTimersByTimeAsync(14_999);
      expect(statuses).toEqual(['saving']);
      await vi.advanceTimersByTimeAsync(1);
      expect(statuses.at(-1)).toBe('offline');
    });

    it('leaves no pending timer once a send settles', async () => {
      vi.useFakeTimers();
      const statuses: Array<string> = [];
      const queue = new LatestRevisionQueue({
        initialRevision: 1,
        write: async (value: { revision: number }) => ({ revision: value.revision + 1 }),
        onStatus: (status) => statuses.push(status),
      });
      queue.push({ revision: 0 });
      await vi.advanceTimersByTimeAsync(0);
      expect(statuses.at(-1)).toBe('synced');
      expect(vi.getTimerCount()).toBe(0);
    });

    it('leaves no pending timer after a failed send', async () => {
      vi.useFakeTimers();
      const queue = new LatestRevisionQueue({
        initialRevision: 1,
        write: (): Promise<{ revision: number }> => Promise.reject(new Error('down')),
        onStatus: () => {},
      });
      queue.push({ revision: 0 });
      await vi.advanceTimersByTimeAsync(0);
      expect(vi.getTimerCount()).toBe(0);
    });

    it('detaches every abort listener it adds once a send settles', async () => {
      const live = new Map<EventTarget, number>();
      const add = EventTarget.prototype.addEventListener;
      const remove = EventTarget.prototype.removeEventListener;
      EventTarget.prototype.addEventListener = function (this: EventTarget, type: string, ...rest: Array<never>) {
        if (this instanceof AbortSignal && type === 'abort') live.set(this, (live.get(this) ?? 0) + 1);
        return add.call(this, type, ...(rest as [never]));
      } as typeof add;
      EventTarget.prototype.removeEventListener = function (this: EventTarget, type: string, ...rest: Array<never>) {
        if (this instanceof AbortSignal && type === 'abort') live.set(this, (live.get(this) ?? 0) - 1);
        return remove.call(this, type, ...(rest as [never]));
      } as typeof remove;
      try {
        const statuses: Array<string> = [];
        const queue = new LatestRevisionQueue({
          initialRevision: 1,
          write: async (value: { revision: number }) => ({ revision: value.revision + 1 }),
          onStatus: (status) => statuses.push(status),
        });
        for (let index = 0; index < 3; index += 1) {
          queue.push({ revision: 0 });
          await vi.waitFor(() => expect(statuses.filter((status) => status === 'synced')).toHaveLength(index + 1));
        }
        expect([...live.values()].reduce((sum, count) => sum + count, 0)).toBe(0);
        expect(live.size).toBeGreaterThan(0);
      } finally {
        EventTarget.prototype.addEventListener = add;
        EventTarget.prototype.removeEventListener = remove;
      }
    });

    it('stop aborts the send in flight without reporting a status', async () => {
      const statuses: Array<string> = [];
      let seen: AbortSignal | undefined;
      const queue = new LatestRevisionQueue({
        initialRevision: 1,
        write: (value, signal) => {
          seen = signal;
          return hangUntilAborted(value, signal);
        },
        onStatus: (status) => statuses.push(status),
      });
      queue.push({ revision: 0 });
      await vi.waitFor(() => expect(seen).toBeDefined());
      queue.stop();
      await vi.waitFor(() => expect(seen?.aborted).toBe(true));
      expect(statuses).toEqual(['saving']);
    });
  });
});
