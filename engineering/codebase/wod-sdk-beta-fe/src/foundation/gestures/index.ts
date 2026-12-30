// Headless drag and long-press recognizers over pure gesture math; nothing throws or leaks.

// Vocabulary — the values a consumer switches on, Vue-free
export { SwipeDirection } from './enums/SwipeDirection';
export { GestureAxis } from './enums/GestureAxis';

// Pure core — the whole of the recognition arithmetic, independently testable
export {
  type GesturePoint,
  type GestureSample,
  gestureVelocity,
  windowedVelocity,
  swipeDirection,
  pointerDistance,
  pointerAngle,
  pointerCenter,
  pinchScale,
  pinchRotation,
  normalizeAngle,
  constrainToAxis,
  exceedsThreshold,
  withinTolerance,
  acceptsPointerType,
  clampLongPressDelay,
} from './GestureMath';

// Single-pointer drag
export { useDrag, type DragPayload, type DragHandlers, type DragOptions } from './hooks/UseDrag';

// Hold — delay bounded by the shared `PressExtensions.longPressDelayMs`
export { useLongPress, type LongPressPayload, type LongPressOptions } from './hooks/UseLongPress';
