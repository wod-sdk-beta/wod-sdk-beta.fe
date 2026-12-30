/** Defines the axis a gesture is constrained to. */
export const GestureAxis = {
  /** Refers to horizontal only: vertical movement neither starts the gesture nor is reported. */
  X: 'x',
  /** Refers to vertical only: horizontal movement neither starts the gesture nor is reported. */
  Y: 'y',
  /** Refers to either axis, recognised by straight-line distance with both deltas reported. */
  Both: 'both',
} as const;

export type GestureAxis = (typeof GestureAxis)[keyof typeof GestureAxis];
