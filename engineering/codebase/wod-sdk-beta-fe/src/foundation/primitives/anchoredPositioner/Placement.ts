/** Defines where a floating layer sits against its anchor: a side, centred on it or aligned to one of its ends. */
export const Placement = {
  /** Refers to placement above the anchor, centred. */
  Top: 'top',
  /** Refers to placement above the anchor, aligned to its start. */
  TopStart: 'top-start',
  /** Refers to placement above the anchor, aligned to its end. */
  TopEnd: 'top-end',
  /** Refers to placement right of the anchor, centred. */
  Right: 'right',
  /** Refers to placement right of the anchor, aligned to its start. */
  RightStart: 'right-start',
  /** Refers to placement right of the anchor, aligned to its end. */
  RightEnd: 'right-end',
  /** Refers to placement below the anchor, centred. */
  Bottom: 'bottom',
  /** Refers to placement below the anchor, aligned to its start. */
  BottomStart: 'bottom-start',
  /** Refers to placement below the anchor, aligned to its end. */
  BottomEnd: 'bottom-end',
  /** Refers to placement left of the anchor, centred. */
  Left: 'left',
  /** Refers to placement left of the anchor, aligned to its start. */
  LeftStart: 'left-start',
  /** Refers to placement left of the anchor, aligned to its end. */
  LeftEnd: 'left-end',
} as const;

export type Placement = (typeof Placement)[keyof typeof Placement];
