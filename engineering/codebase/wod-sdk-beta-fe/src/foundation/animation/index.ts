// Imperative motion: a WAAPI wrapper and FLIP layout animation for elements that stay mounted.

export {
  animate,
  applyFinalKeyframe,
  noopAnimationHandle,
  AnimationDefaults,
  type AnimateOptions,
  type AnimationHandle,
  type AnimationKeyframes,
} from './Animate';

export {
  measureRect,
  computeFlipTransform,
  isIdentityFlip,
  formatFlipTransform,
  playFlip,
  type FlipOptions,
  type FlipTransform,
  type RectLike,
} from './Flip';

export { useFlip, type UseFlipOptions } from './UseFlip';

export { useMotionLoop, type MotionLoop, type MotionLoopOptions } from './UseMotionLoop';

export { useNumberTween, easeOutCubic, type NumberTween, type NumberTweenOptions } from './UseNumberTween';

export { AnimatedLayout, type AnimatedLayoutProps } from './animatedLayout';

export { TransitionExtensions } from './TransitionExtensions';
export type { PresenceAnimationDurationProp, PresenceAnimationDuration } from './TransitionExtensions';
