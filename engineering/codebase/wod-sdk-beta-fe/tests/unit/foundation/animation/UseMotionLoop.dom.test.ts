import { mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, nextTick, ref, shallowRef } from 'vue';
import { useMotionLoop, type MotionLoop, type MotionLoopOptions } from '@src/foundation/animation';
import { stubMotionPreference } from '../../../support/MotionPreference';

const wrappers: Array<VueWrapper> = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  vi.unstubAllGlobals();
});

const flow: MotionLoop = { keyframes: [{ strokeDashoffset: 0 }, { strokeDashoffset: -12 }], durationMs: 600 };

/** An element whose animations the test watches. */
function animated() {
  const element = document.createElement('div');
  const started: Array<{
    frames: unknown;
    options: unknown;
    play: ReturnType<typeof vi.fn>;
    pause: ReturnType<typeof vi.fn>;
    cancel: ReturnType<typeof vi.fn>;
  }> = [];
  element.animate = ((frames: unknown, options: unknown) => {
    const run = { frames, options, play: vi.fn(), pause: vi.fn(), cancel: vi.fn() };
    started.push(run);
    return Object.assign(run, { addEventListener: vi.fn(), finish: vi.fn() }) as unknown as Animation;
  }) as typeof element.animate;
  return { element, started };
}

/** An `IntersectionObserver` the test fires by hand. */
function observed() {
  const observers: Array<{ report: (isIntersecting: boolean) => void; disconnected: boolean }> = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      private readonly record: (typeof observers)[number];
      constructor(callback: IntersectionObserverCallback) {
        this.record = {
          disconnected: false,
          report: (isIntersecting) =>
            callback([{ isIntersecting } as IntersectionObserverEntry], this as unknown as IntersectionObserver),
        };
        observers.push(this.record);
      }
      observe() {}
      disconnect() {
        this.record.disconnected = true;
      }
    },
  );
  return observers;
}

function run(element: Element, loop: () => MotionLoop | undefined, options: () => MotionLoopOptions = () => ({})) {
  const target = shallowRef<Element | null>(element);
  const wrapper = mount(
    defineComponent({
      setup() {
        useMotionLoop(target, loop, options);
        return () => h('div');
      },
    }),
  );
  wrappers.push(wrapper);
  return { target, wrapper };
}

describe('useMotionLoop', () => {
  it('runs the movement for ever at an even pace', () => {
    observed();
    const { element, started } = animated();
    run(element, () => flow);
    expect(started).toHaveLength(1);
    expect(started[0]!.frames).toEqual(flow.keyframes);
    expect(started[0]!.options).toMatchObject({ duration: 600, iterations: Infinity, easing: 'linear' });
  });

  it('keeps the round under way when its getters build the same movement again', async () => {
    observed();
    const { element, started } = animated();
    const tick = ref(0);
    run(element, () => (tick.value < 0 ? undefined : { ...flow }));
    tick.value = 1;
    await nextTick();
    expect(started).toHaveLength(1);
    expect(started[0]!.cancel).not.toHaveBeenCalled();
  });

  it('pauses out of view and plays again in view', () => {
    const observers = observed();
    const { element, started } = animated();
    run(element, () => flow);

    observers[0]!.report(false);
    expect(started[0]!.pause).toHaveBeenCalledTimes(1);
    observers[0]!.report(true);
    expect(started[0]!.play).toHaveBeenCalledTimes(1);
  });

  it('cancels when the movement goes, starts again when it returns, and cancels on unmount', async () => {
    const observers = observed();
    const { element, started } = animated();
    const isRunning = ref(true);
    const { wrapper } = run(element, () => (isRunning.value ? flow : undefined));

    isRunning.value = false;
    await nextTick();
    expect(started[0]!.cancel).toHaveBeenCalled();
    expect(observers[0]!.disconnected).toBe(true);

    isRunning.value = true;
    await nextTick();
    expect(started).toHaveLength(2);
    wrapper.unmount();
    wrappers.splice(wrappers.indexOf(wrapper), 1);
    expect(started[1]!.cancel).toHaveBeenCalled();
  });

  it('keeps the element still where the reader asks for less motion, unless told otherwise', async () => {
    observed();
    stubMotionPreference(true);
    const still = animated();
    run(still.element, () => flow);
    await nextTick();
    expect(still.started.every((entry) => entry.cancel.mock.calls.length === 1)).toBe(true);
    expect(still.element.getAttribute('style')).toBeNull();

    const forced = animated();
    run(
      forced.element,
      () => flow,
      () => ({ isReducedMotion: false }),
    );
    await nextTick();
    expect(forced.started).toHaveLength(1);
    expect(forced.started[0]!.cancel).not.toHaveBeenCalled();
  });

  it.each([0, -1, Number.NaN])('keeps the element still, with no style left, for a round of %s ms', (durationMs) => {
    observed();
    const { element, started } = animated();
    expect(() => run(element, () => ({ ...flow, durationMs }))).not.toThrow();
    expect(started).toHaveLength(0);
    expect(element.getAttribute('style')).toBeNull();
  });

  it('stops a run under way when the reader asks for less motion, and goes on when they take it back', async () => {
    observed();
    const preference = stubMotionPreference();
    const { element, started } = animated();
    run(element, () => flow);
    await preference.set(true);
    expect(started[0]!.cancel).toHaveBeenCalledOnce();
    expect(started).toHaveLength(1);
    await preference.set(false);
    expect(started).toHaveLength(2);
  });

  it('does nothing for a host without element animations', () => {
    observed();
    const element = document.createElement('div');
    Object.defineProperty(element, 'animate', { value: undefined });
    expect(() => run(element, () => flow)).not.toThrow();
  });
});
