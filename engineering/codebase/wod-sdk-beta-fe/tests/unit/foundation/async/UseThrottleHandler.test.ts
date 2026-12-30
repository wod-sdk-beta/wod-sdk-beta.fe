import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useThrottleHandler } from '@src/foundation/async';

beforeEach(() => {
  vi.useFakeTimers({ now: 1_000_000 });
});

afterEach(() => {
  vi.useRealTimers();
});

const press = (): Event => new Event('click', { cancelable: true });

describe('useThrottleHandler', () => {
  it('runs the first call of a window and prevents the rest', () => {
    const handler = vi.fn();
    const onClick = useThrottleHandler(handler, 500);
    const second = press();
    onClick(press());
    vi.advanceTimersByTime(499);
    onClick(second);
    expect(handler).toHaveBeenCalledTimes(1);
    expect(second.defaultPrevented).toBe(true);

    vi.advanceTimersByTime(1);
    onClick(press());
    expect(handler).toHaveBeenCalledTimes(2);
  });

  it('keeps running after the clock is set back', () => {
    const handler = vi.fn();
    const onClick = useThrottleHandler(handler, 500);
    onClick(press());
    vi.setSystemTime(400_000);
    onClick(press());
    expect(handler).toHaveBeenCalledTimes(2);
  });

  it('runs every call without a window', () => {
    const handler = vi.fn();
    const onClick = useThrottleHandler(handler, undefined);
    onClick(press());
    onClick(press());
    expect(handler).toHaveBeenCalledTimes(2);
  });
});
