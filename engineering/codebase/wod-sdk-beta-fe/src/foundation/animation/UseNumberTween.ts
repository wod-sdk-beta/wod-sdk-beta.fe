import { getCurrentScope, onScopeDispose, shallowRef, type ShallowRef } from 'vue';

/** The default easing: fast at first, settling into the target. */
export const easeOutCubic = (t: number): number => 1 - Math.pow(1 - t, 3);

/** Defines one tween run. */
export interface NumberTweenOptions {
  /** The value to start from. Defaults to the value the tween shows now, so a retarget continues from where it is. */
  readonly from?: number;

  /** The run length in ms. A value that is not a positive finite number settles at the target at once. */
  readonly duration: number;

  /** The easing applied to the normalized time. Default {@link easeOutCubic}. */
  readonly easing?: (t: number) => number;
}

/** Represents the live handle of a number tween. */
export interface NumberTween {
  /** The value being shown now. */
  readonly value: Readonly<ShallowRef<number>>;

  /** Tweens the shown value to `target` on animation frames, replacing any run in flight. */
  tweenTo: (target: number, options: NumberTweenOptions) => void;

  /** Stops any run and shows `target` at once. */
  settle: (target: number) => void;

  /** Stops any run and keeps the value shown now. */
  cancel: () => void;
}

/**
 * Tweens a number on animation frames — the one loop behind `CountUpText` and `AnimatedNumberText`.
 *
 * The run stops with the surrounding scope. Reduced motion is the caller's decision: it calls
 * {@link NumberTween.settle} instead of {@link NumberTween.tweenTo}.
 *
 * @param initial The value shown before any run.
 * @returns The live handle.
 */
export function useNumberTween(initial: number): NumberTween {
  const value = shallowRef(initial);
  let frame = 0;

  const cancel = (): void => {
    cancelAnimationFrame(frame);
    frame = 0;
  };

  const settle = (target: number): void => {
    cancel();
    value.value = target;
  };

  const tweenTo = (
    target: number,
    { from = value.value, duration, easing = easeOutCubic }: NumberTweenOptions,
  ): void => {
    cancel();
    if (!Number.isFinite(duration) || duration <= 0 || from === target) {
      value.value = target;
      return;
    }
    const start = performance.now();
    const tick = (now: number): void => {
      const t = Math.min(1, (now - start) / duration);
      value.value = t < 1 ? from + (target - from) * easing(t) : target;
      frame = t < 1 ? requestAnimationFrame(tick) : 0;
    };
    frame = requestAnimationFrame(tick);
  };

  if (getCurrentScope()) onScopeDispose(cancel);

  return { value, tweenTo, settle, cancel };
}
