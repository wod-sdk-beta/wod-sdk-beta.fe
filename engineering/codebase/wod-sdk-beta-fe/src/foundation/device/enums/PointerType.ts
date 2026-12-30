/** Defines the precision of the primary pointer, spelled as the CSS `pointer` values. */
export const PointerType = {
  /** Refers to a finger or a remote, which needs large targets. */
  Coarse: 'coarse',
  /** Refers to a mouse, trackpad or stylus. */
  Fine: 'fine',
  /** Refers to no pointer, and the SSR answer. */
  None: 'none',
} as const;

export type PointerType = (typeof PointerType)[keyof typeof PointerType];
