/** Defines the alignment of items along an axis. */
export const Align = {
  /** Refers to alignment at the logical start. */
  Start: 'start',
  /** Refers to centered alignment. */
  Center: 'center',
  /** Refers to alignment at the logical end. */
  End: 'end',
} as const;

export type Align = (typeof Align)[keyof typeof Align];

/** Defines the start or end side of a row, mirrored in a right-to-left page. */
export type InlineSide = Exclude<Align, typeof Align.Center>;
