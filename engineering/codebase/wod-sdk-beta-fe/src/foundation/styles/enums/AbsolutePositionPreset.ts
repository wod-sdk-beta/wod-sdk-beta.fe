import { Align } from './Align';
import { CornerPosition } from './CornerPosition';
import { Side } from './Side';

/** Defines the nine anchors of an absolutely positioned box, by writing direction; kebab-case, as its corners. */
export const AbsolutePositionPreset = {
  ...CornerPosition,
  /** Refers to the top edge, centred. */
  Top: Side.Top,
  /** Refers to the bottom edge, centred. */
  Bottom: Side.Bottom,
  /** Refers to the edge at the inline start, centred. */
  Start: Align.Start,
  /** Refers to the edge at the inline end, centred. */
  End: Align.End,
  /** Refers to the dead center. */
  Center: Align.Center,
} as const;

export type AbsolutePositionPreset = (typeof AbsolutePositionPreset)[keyof typeof AbsolutePositionPreset];
