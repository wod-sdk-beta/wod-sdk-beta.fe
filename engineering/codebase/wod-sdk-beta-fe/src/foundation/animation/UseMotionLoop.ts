import { computed, toValue, watch, type MaybeRefOrGetter } from 'vue';

import { useReducedMotion } from '../device';
import { observeIntersection } from '../observers';

import { animate, type AnimationKeyframes } from './Animate';

/** The pace of a round: even, so the end of one round meets the start of the next. */
const LoopEasing = 'linear';

/** Defines one endless movement of an element. */
export interface MotionLoop {
  /** The frames of one round. */
  readonly keyframes: AnimationKeyframes;

  /** How long one round takes (ms); anything but a positive number keeps the element still. */
  readonly durationMs: number;
}

/** Tunes a `useMotionLoop` binding. */
export interface MotionLoopOptions {
  /** Overrides the reader's reduced-motion setting: `true` keeps the element still. */
  readonly isReducedMotion?: boolean;
}

/** Loops an element's movement while `loop` gives one and the element is in view, never under reduced motion. */
export function useMotionLoop(
  element: MaybeRefOrGetter<Element | null | undefined>,
  loop: MaybeRefOrGetter<MotionLoop | undefined>,
  options: MaybeRefOrGetter<MotionLoopOptions> = {},
): void {
  const prefersReducedMotion = useReducedMotion();

  // By value, so a getter that builds the same movement again does not restart the round under way.
  const moving = computed<MotionLoop | undefined>((previous) => {
    const next = (toValue(options).isReducedMotion ?? prefersReducedMotion.value) ? undefined : toValue(loop);
    const isSame =
      previous?.durationMs === next?.durationMs &&
      JSON.stringify(previous?.keyframes) === JSON.stringify(next?.keyframes);
    return isSame ? previous : next;
  });

  watch(
    [() => toValue(element), moving],
    ([target, movement], _previous, onCleanup) => {
      if (!target || !movement || !(movement.durationMs > 0) || typeof target.animate !== 'function') return;

      const handle = animate(target, movement.keyframes, {
        durationMs: movement.durationMs,
        easing: LoopEasing,
        iterations: Infinity,
      });
      // An animation nobody sees still costs a style pass on every frame.
      const unobserve = observeIntersection(target, (entry) => (entry.isIntersecting ? handle.play() : handle.pause()));
      onCleanup(() => {
        unobserve();
        handle.cancel();
      });
    },
    { immediate: true },
  );
}
