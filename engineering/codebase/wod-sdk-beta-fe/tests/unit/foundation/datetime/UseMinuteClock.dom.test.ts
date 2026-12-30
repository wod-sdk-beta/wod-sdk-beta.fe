import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, watchSyncEffect } from 'vue';
import { useMinuteClock, useToday } from '@src/foundation/datetime';

const Clock = defineComponent(() => {
  const now = useMinuteClock();
  return () => h('time', new Date(now.value).toISOString().slice(11, 19));
});

function freeze(at: string): void {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  vi.setSystemTime(new Date(at));
}

/** Shows or hides the page. */
function show(state: DocumentVisibilityState): void {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
  document.dispatchEvent(new Event('visibilitychange'));
}

describe('useMinuteClock', () => {
  it('moves every reader on the minute with one timer, and stops with the last reader', async () => {
    freeze('2026-11-30T20:00:20Z');
    const first = mount(Clock);
    const second = mount(Clock);
    // Vue's own probe for its devtools runs once, three seconds after the first mount of the worker.
    await vi.advanceTimersByTimeAsync(5_000);
    expect(vi.getTimerCount()).toBe(1);
    await vi.advanceTimersByTimeAsync(34_000);
    expect([first.text(), second.text()]).toEqual(['20:00:20', '20:00:20']);
    await vi.advanceTimersByTimeAsync(1_000);
    expect([first.text(), second.text()]).toEqual(['20:01:00', '20:01:00']);

    first.unmount();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(second.text()).toBe('20:02:00');
    second.unmount();
    expect(vi.getTimerCount()).toBe(0);
    show('visible');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('holds no timer while the page is hidden, and reads the time when it shows', async () => {
    freeze('2026-11-30T20:00:20Z');
    const wrapper = mount(Clock);
    await vi.advanceTimersByTimeAsync(5_000);
    show('hidden');
    expect(vi.getTimerCount()).toBe(0);
    await vi.advanceTimersByTimeAsync(600_000);
    expect(wrapper.text()).toBe('20:00:20');
    show('visible');
    await nextTick();
    expect(wrapper.text()).toBe('20:10:25');
    expect(vi.getTimerCount()).toBe(1);
  });
});

describe('useToday', () => {
  it('reports a new day at the midnight of its zone, and nothing on the minutes between', async () => {
    freeze('2026-12-01T10:57:30Z');
    const days: Array<string> = [];
    mount(
      defineComponent(() => {
        const today = useToday(() => 'Pacific/Pago_Pago');
        watchSyncEffect(() => days.push(String(today.value)));
        return () => null;
      }),
    );
    await vi.advanceTimersByTimeAsync(120_000);
    expect(days).toEqual(['2026-11-30']);
    await vi.advanceTimersByTimeAsync(30_000);
    expect(days).toEqual(['2026-11-30', '2026-12-01']);
  });
});
