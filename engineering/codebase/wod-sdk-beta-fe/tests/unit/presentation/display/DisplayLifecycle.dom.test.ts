import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { nextTick } from 'vue';
import { stubIntersectionObserver, type IntersectionObserverStub } from '@src/testing';
import AnimatedNumberText from '@src/presentation/display/animatedNumberText/AnimatedNumberText.vue';
import { stubMotionPreference } from '../../../support/MotionPreference';

/** The animated frame; `wrapper.text()` also holds the `sr-only` final value a reader gets. */
const frameText = (wrapper: VueWrapper): string => wrapper.get('[aria-hidden="true"]').text();

function animationFrames() {
  let id = 0;
  const pending = new Map<number, FrameRequestCallback>();
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    pending.set(++id, callback);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => pending.delete(handle));
  return {
    pending,
    tick: async () => {
      const callbacks = [...pending.values()];
      pending.clear();
      callbacks.forEach((callback) => callback(performance.now() + 2000));
      await nextTick();
    },
  };
}

let observer: IntersectionObserverStub;
beforeEach(() => {
  observer = stubIntersectionObserver();
});
afterEach(() => observer.restore());

describe('count on view', () => {
  it('holds `from` until the number is first in view, then counts once', async () => {
    const frames = animationFrames();
    const wrapper = mount(AnimatedNumberText, { props: { value: 10, from: 0, canTriggerOnView: true } });
    await nextTick();
    expect(frameText(wrapper)).toBe('0');
    expect(frames.pending.size).toBe(0);
    observer.fire(false);
    expect(frames.pending.size).toBe(0);
    observer.fire();
    expect(observer.watching()).toBe(0);
    await frames.tick();
    expect(frameText(wrapper)).toBe('10');
    await wrapper.setProps({ value: 20 });
    await frames.tick();
    expect(frameText(wrapper)).toBe('20');
  });

  it('counts to the value current when it comes into view', async () => {
    const frames = animationFrames();
    const wrapper = mount(AnimatedNumberText, { props: { value: 10, from: 0, canTriggerOnView: true } });
    await nextTick();
    await wrapper.setProps({ value: 30 });
    expect(frames.pending.size).toBe(0);
    expect(observer.watching()).toBe(1);
    observer.fire();
    await frames.tick();
    expect(frameText(wrapper)).toBe('30');
  });

  it('stops watching when it unmounts', async () => {
    const wrapper = mount(AnimatedNumberText, { props: { value: 10, from: 0, canTriggerOnView: true } });
    await nextTick();
    expect(observer.watching()).toBe(1);
    wrapper.unmount();
    expect(observer.watching()).toBe(0);
  });

  it('counts at once where there is no IntersectionObserver', async () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const frames = animationFrames();
    const wrapper = mount(AnimatedNumberText, { props: { value: 10, from: 0, canTriggerOnView: true } });
    await nextTick();
    expect(frames.pending.size).toBe(1);
    await frames.tick();
    expect(frameText(wrapper)).toBe('10');
  });
});

describe('count motion', () => {
  it.each([0, -1, Number.NaN, Number.POSITIVE_INFINITY])(
    'settles a duration of %s without a frame loop',
    async (durationMs) => {
      const frames = animationFrames();
      const wrapper = mount(AnimatedNumberText, { props: { value: 10, from: 0, durationMs } });
      await nextTick();
      expect(frameText(wrapper)).toBe('10');
      expect(frames.pending.size).toBe(0);
    },
  );

  it.each(['from', 'change'])('stops the frames of a run started by %s when reduced motion turns on', async (kind) => {
    const frames = animationFrames();
    const preference = stubMotionPreference();
    const wrapper =
      kind === 'from'
        ? mount(AnimatedNumberText, { props: { value: 10, from: 0 } })
        : mount(AnimatedNumberText, { props: { value: 1 } });
    if (kind === 'change') await wrapper.setProps({ value: 10 });
    await nextTick();
    expect(frames.pending.size).toBe(1);
    await preference.set(true);
    expect(frameText(wrapper)).toBe('10');
    expect(frames.pending.size).toBe(0);
  });

  it('shows the value and watches nothing under reduced motion', async () => {
    const frames = animationFrames();
    stubMotionPreference(true);
    const wrapper = mount(AnimatedNumberText, { props: { value: 10, from: 0, canTriggerOnView: true } });
    await nextTick();
    expect(frameText(wrapper)).toBe('10');
    expect(frames.pending.size).toBe(0);
    expect(observer.watching()).toBe(0);
  });

  it('settles an animated number when its duration becomes negative', async () => {
    const frames = animationFrames();
    const wrapper = mount(AnimatedNumberText, { props: { value: 1 } });
    await wrapper.setProps({ value: 10, durationMs: -1 });
    expect(frameText(wrapper)).toBe('10');
    expect(frames.pending.size).toBe(0);
  });
});
