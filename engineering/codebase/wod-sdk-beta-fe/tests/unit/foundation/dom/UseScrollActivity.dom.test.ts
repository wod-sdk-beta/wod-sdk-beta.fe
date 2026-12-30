import { effectScope, nextTick, shallowRef } from 'vue';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScrollIdleDelay, ScrollingAttribute, useScrollActivity } from '@src/foundation/dom/hooks/UseScrollActivity';

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

/** Runs the hook over a target and a switch the test can change. */
function setup() {
  const scope = effectScope();
  const [first, second] = [document.createElement('div'), document.createElement('div')];
  const target = shallowRef<HTMLElement | null>(first);
  const isEnabled = shallowRef(true);
  scope.run(() => useScrollActivity(target, isEnabled));
  const isMarked = (element: HTMLElement) => element.hasAttribute(ScrollingAttribute);
  return { scope, first, second, target, isEnabled, isMarked };
}

describe('useScrollActivity', () => {
  it('marks the element while it scrolls and clears the mark once it has been still', async () => {
    const { scope, first, isMarked } = setup();
    await nextTick();
    first.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(ScrollIdleDelay - 1);
    first.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(ScrollIdleDelay - 1);
    expect(isMarked(first)).toBe(true);
    vi.advanceTimersByTime(1);
    expect(isMarked(first)).toBe(false);
    scope.stop();
  });

  it('clears the mark when it is turned off and when its scope stops', async () => {
    const { scope, first, isEnabled, isMarked } = setup();
    await nextTick();
    first.dispatchEvent(new Event('scroll'));
    isEnabled.value = false;
    await nextTick();
    expect(isMarked(first)).toBe(false);
    isEnabled.value = true;
    await nextTick();
    first.dispatchEvent(new Event('scroll'));
    expect(isMarked(first)).toBe(true);
    scope.stop();
    expect(isMarked(first)).toBe(false);
  });

  it('clears the mark of an element it leaves for another', async () => {
    const { scope, first, second, target, isMarked } = setup();
    await nextTick();
    first.dispatchEvent(new Event('scroll'));
    target.value = second;
    await nextTick();
    second.dispatchEvent(new Event('scroll'));
    vi.advanceTimersByTime(ScrollIdleDelay);
    expect([isMarked(first), isMarked(second)]).toEqual([false, false]);
    scope.stop();
  });
});
