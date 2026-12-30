import { CornerPosition } from './CornerPosition';

/** Defines where a floating action pins on the viewport: a corner or an edge centre, by writing direction. */
export const FloatingCorner = {
  ...CornerPosition,
  /** Refers to the top edge, centred. */
  TopCenter: 'top-center',
  /** Refers to the bottom edge, centred. */
  BottomCenter: 'bottom-center',
} as const;

export type FloatingCorner = (typeof FloatingCorner)[keyof typeof FloatingCorner];
