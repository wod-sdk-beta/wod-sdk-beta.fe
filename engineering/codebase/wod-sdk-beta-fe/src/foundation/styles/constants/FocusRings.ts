/* Provides the keyboard focus ring — what a focusable target shows when a key, not a pointer, reaches it. */

/**
 * The 2px keyboard focus ring classes, shown on `:focus-visible` only.
 * @remarks Outline members differ in the gap to the edge and `Ring` is a box shadow; written in full for Tailwind.
 */
export const FocusRing = {
  /** Draws the ring 2px off the target — a link, a pill or a row. */
  Default: 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  /** Draws the ring 1px off the target — a small cell in a dense grid. */
  Snug: 'focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring',
  /** Draws the ring 4px off the target — a large block whose edge would hide a closer one. */
  Roomy: 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring',
  /** Draws the ring on the target's edge with no gap — a target that sits flush in a clipped box. */
  Flush: 'focus-visible:outline-2 focus-visible:outline-ring',
  /** Draws the ring as a box shadow and hides the outline — the look a control, a tab or a row of the kit has. */
  Ring: 'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
} as const;
