import { describe, expect, it, vi } from 'vitest';
import { effectScope, nextTick } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { useNumberTween } from '@src/foundation/animation';
import { AnimatedNumberText } from '@src/presentation/display';

/*
 * A number tween renders its final value once for assistive technology and keeps the animated frame out of the
 * accessibility tree, so a reader never hears every frame. `requestAnimationFrame` and the clock are stubbed.
 */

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

const linear = (t: number): number => t;

describe('number tween', () => {
  it('exposes only the final value to assistive technology mid-animation', async () => {
    const loop = frames();
    const wrapper = mount(AnimatedNumberText, { props: { value: 0, durationMs: 1000 } });
    await wrapper.setProps({ value: 100 });
    await loop.at(300);
    expect(frame(wrapper)).toBe('66');
    expect(announced(wrapper)).toBe('100');
    await loop.at(1000);
    expect(frame(wrapper)).toBe('100');
    expect(announced(wrapper)).toBe('100');
  });

  it('shows the value at once on mount when no `from` is given', async () => {
    const loop = frames();
    const wrapper = mount(AnimatedNumberText, { props: { value: 100 } });
    await nextTick();
    expect(frame(wrapper)).toBe('100');
    expect(loop.pending.size).toBe(0);
  });

  it('counts the first run from `from`, and continues a later change from the number on screen', async () => {
    const loop = frames();
    const wrapper = mount(AnimatedNumberText, { props: { value: 100, from: 40, durationMs: 1000, easing: linear } });
    await nextTick();
    expect(frame(wrapper)).toBe('40');
    expect(announced(wrapper)).toBe('100');
    await loop.at(500);
    expect(frame(wrapper)).toBe('70');
    await wrapper.setProps({ value: 170, from: 0 });
    await loop.at(500);
    expect(frame(wrapper)).toBe('120');
  });

  it('keeps the pace of a run when a re-render hands it a new easing or length', async () => {
    const loop = frames();
    const wrapper = mount(AnimatedNumberText, { props: { value: 100, from: 0, durationMs: 1000, easing: linear } });
    await nextTick();
    await loop.at(500);
    await wrapper.setProps({ easing: (t: number) => t, durationMs: 2000 });
    await loop.at(750);
    expect(frame(wrapper)).toBe('75');
  });

  it('shows no minus on the way past zero', async () => {
    const loop = frames();
    const wrapper = mount(AnimatedNumberText, { props: { value: -10, from: 10, durationMs: 1000, easing: linear } });
    await nextTick();
    await loop.at(510);
    expect(frame(wrapper)).toBe('0');
  });

  it('never steps behind its start when the frame began before the run', async () => {
    const loop = frames();
    const scope = effectScope();
    const tween = scope.run(() => useNumberTween(0))!;
    tween.tweenTo(100, { durationMs: 1000 });
    // A frame carries the time it began, which a busy task may already be past when it starts the run.
    await loop.at(-12);
    expect(tween.value.value).toBe(0);
    await loop.at(1000);
    expect(tween.value.value).toBe(100);
    scope.stop();
  });

  it('useNumberTween eases to the target', async () => {
    const loop = frames();
    const scope = effectScope();
    const tween = scope.run(() => useNumberTween(0))!;
    tween.tweenTo(100, { durationMs: 1000, easing: (t) => t * t });
    expect(tween.value.value).toBe(0);
    await loop.at(500);
    expect(tween.value.value).toBe(25);
    await loop.at(1000);
    expect(tween.value.value).toBe(100);
    expect(loop.pending.size).toBe(0);
    scope.stop();
  });
});
