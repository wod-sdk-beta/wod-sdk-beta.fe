/** Defines the device behind a pointer event, as `PointerEvent.pointerType` reports it. */
export const PointerKind = {
  /** Refers to a mouse or trackpad. */
  Mouse: 'mouse',
  /** Refers to a finger on a touch screen. */
  Touch: 'touch',
  /** Refers to a stylus. */
  Pen: 'pen',
} as const;

export type PointerKind = (typeof PointerKind)[keyof typeof PointerKind];
