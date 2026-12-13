import { afterEach, describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { useNumberTween } from '@src/foundation/animation';
import { AnimatedNumberText, CountUpText } from '@src/presentation/display';

/*
 * FE2-21: a number tween renders its final value once for assistive technology and keeps the animated frame out of
 * the accessibility tree, so a reader never hears every frame. `requestAnimationFrame` and the clock are stubbed.
 */

const wrappers: VueWrapper[] = [];
afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** Stubs the frame loop: `at(ms)` runs the queued frames as if `ms` had passed since the tween began at 0. */
function frames() {
  let id = 0;
  const pending = new Map<number, FrameRequestCallback>();
  vi.spyOn(performance, 'now').mockReturnValue(0);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    pending.set(++id, callback);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => pending.delete(handle));
  return {
    pending,
    at: async (ms: number) => {
      const callbacks = [...pending.values()];
      pending.clear();
      callbacks.forEach((callback) => callback(ms));
      await nextTick();
    },
  };
}

/** The text a reader gets: everything outside an `aria-hidden` subtree. */
function announced(wrapper: VueWrapper): string {
  const clone = wrapper.element.cloneNode(true) as HTMLElement;
  clone.querySelectorAll('[aria-hidden="true"]').forEach((node) => node.remove());
  return clone.textContent ?? '';
}

/** The animated frame, which is what a sighted reader sees. */
const frame = (wrapper: VueWrapper): string => wrapper.get('[aria-hidden="true"]').text();

describe('number tween', () => {
  it('CountUpText exposes only the final value to assistive technology mid-animation', async () => {
    const loop = frames();
    const wrapper = mount(CountUpText, { props: { to: 100, duration: 1000 } });
    wrappers.push(wrapper);
    await nextTick();
    await loop.at(300);
    expect(frame(wrapper)).toBe('66');
    expect(announced(wrapper)).toBe('100');
    await loop.at(1000);
    expect(frame(wrapper)).toBe('100');
    expect(announced(wrapper)).toBe('100');
  });

  it('AnimatedNumberText exposes only the final value mid-animation', async () => {
    const loop = frames();
    const wrapper = mount(AnimatedNumberText, { props: { value: 0, duration: 1000 } });
    wrappers.push(wrapper);
    await wrapper.setProps({ value: 100 });
    await loop.at(300);
    expect(frame(wrapper)).toBe('66');
    expect(announced(wrapper)).toBe('100');
    await loop.at(1000);
    expect(frame(wrapper)).toBe('100');
    expect(announced(wrapper)).toBe('100');
  });

  it('useNumberTween eases to the target', async () => {
    const loop = frames();
    const scope = effectScope();
    const tween = scope.run(() => useNumberTween(0))!;
    tween.tweenTo(100, { duration: 1000, easing: (t) => t * t });
    expect(tween.value.value).toBe(0);
    await loop.at(500);
    expect(tween.value.value).toBe(25);
    await loop.at(1000);
    expect(tween.value.value).toBe(100);
    expect(loop.pending.size).toBe(0);
    scope.stop();
  });
});
