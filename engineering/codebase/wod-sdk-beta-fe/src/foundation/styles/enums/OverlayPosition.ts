/** Defines where a toast stack or bar anchors: physical corners and edge centres, the same in right-to-left. */
export const OverlayPosition = {
  /** Refers to the top-right corner. */
  TopRight: 'top-right',
  /** Refers to the top-left corner. */
  TopLeft: 'top-left',
  /** Refers to the bottom-right corner. */
  BottomRight: 'bottom-right',
  /** Refers to the bottom-left corner. */
  BottomLeft: 'bottom-left',
  /** Refers to the top edge, horizontally centered. */
  TopCenter: 'top-center',
  /** Refers to the bottom edge, horizontally centered. */
  BottomCenter: 'bottom-center',
} as const;

export type OverlayPosition = (typeof OverlayPosition)[keyof typeof OverlayPosition];
