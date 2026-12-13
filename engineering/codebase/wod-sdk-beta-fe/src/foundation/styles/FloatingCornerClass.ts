/* Provides the one logical corner map the floating actions (BackToTopButton, FabButton, SpeedDialGroup) pin by. */

/**
 * Defines where a floating action pins on the viewport — a corner or an edge centre, named by the writing direction
 * (`end` is the right in a left-to-right page and the left in a right-to-left one), never by `left` / `right`.
 */
export const FloatingCorner = {
  /** Refers to the top corner at the inline end. */
  TopEnd: 'top-end',
  /** Refers to the top corner at the inline start. */
  TopStart: 'top-start',
  /** Refers to the bottom corner at the inline end. */
  BottomEnd: 'bottom-end',
  /** Refers to the bottom corner at the inline start. */
  BottomStart: 'bottom-start',
  /** Refers to the top edge, centred. */
  TopCenter: 'top-center',
  /** Refers to the bottom edge, centred. */
  BottomCenter: 'bottom-center',
} as const;

export type FloatingCorner = (typeof FloatingCorner)[keyof typeof FloatingCorner];

/**
 * Contains the classes that pin a `fixed` element to each {@link FloatingCorner}. Logical offsets (`end-6`) follow the
 * writing direction; a centred value keeps `left-1/2 -translate-x-1/2`, which centres the same in both directions.
 * Each class is written out in full, since Tailwind reads class names from the source text.
 */
export const FloatingCornerClass: Readonly<Record<FloatingCorner, string>> = {
  [FloatingCorner.BottomEnd]: 'bottom-6 end-6',
  [FloatingCorner.BottomStart]: 'bottom-6 start-6',
  [FloatingCorner.BottomCenter]: 'bottom-6 left-1/2 -translate-x-1/2',
  [FloatingCorner.TopEnd]: 'top-6 end-6',
  [FloatingCorner.TopStart]: 'top-6 start-6',
  [FloatingCorner.TopCenter]: 'top-6 left-1/2 -translate-x-1/2',
};
