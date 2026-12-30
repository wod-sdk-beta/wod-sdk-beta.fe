/** Defines the way a swipe travelled, in screen coordinates. */
export const SwipeDirection = {
  /** Refers to a pointer moving left, toward a smaller `clientX`. */
  Left: 'left',
  /** Refers to a pointer moving right, toward a larger `clientX`. */
  Right: 'right',
  /** Refers to a pointer moving up, toward a smaller `clientY`. */
  Up: 'up',
  /** Refers to a pointer moving down, toward a larger `clientY`. */
  Down: 'down',
} as const;

export type SwipeDirection = (typeof SwipeDirection)[keyof typeof SwipeDirection];
