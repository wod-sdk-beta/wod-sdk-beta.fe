/** Defines the corner something anchors to, by writing direction; kebab-case values, as Floating UI spells them. */
export const CornerPosition = {
  /** Refers to the top corner at the inline end. */
  TopEnd: 'top-end',
  /** Refers to the top corner at the inline start. */
  TopStart: 'top-start',
  /** Refers to the bottom corner at the inline end. */
  BottomEnd: 'bottom-end',
  /** Refers to the bottom corner at the inline start. */
  BottomStart: 'bottom-start',
} as const;

export type CornerPosition = (typeof CornerPosition)[keyof typeof CornerPosition];
