/** CSS-value extensions — the size-value type, the size and position presets, and `toCss`. */

// =============================================================================
// Tokens (enums + types — individually exported)
// =============================================================================

export type SizeValue = string | number;

/**
 * Defines the canonical size preset vocabulary — shared across components. Each component picks the subset it
 * supports via `Extract<SizePreset, ...>` and owns its internal dimension mapping.
 */
export const SizePreset = {
  /** Refers to the extra-small step. */
  Xs: 'xs',
  /** Refers to the small step. */
  Sm: 'sm',
  /** Refers to the medium (default) step. */
  Md: 'md',
  /** Refers to the large step. */
  Lg: 'lg',
  /** Refers to the extra-large step. */
  Xl: 'xl',
  /** Refers to the 2x extra-large step. */
  Xxl: '2xl',
} as const;

export type SizePreset = (typeof SizePreset)[keyof typeof SizePreset];

/** Defines the absolute-positioning preset — a 9-anchor value-set; pair with raw inset overrides. */
export const AbsolutePositionPreset = {
  /** Refers to the top-right corner. */
  TopRight: 'top-right',
  /** Refers to the top-left corner. */
  TopLeft: 'top-left',
  /** Refers to the bottom-right corner. */
  BottomRight: 'bottom-right',
  /** Refers to the bottom-left corner. */
  BottomLeft: 'bottom-left',
  /** Refers to the top edge, horizontally centered. */
  Top: 'top',
  /** Refers to the bottom edge, horizontally centered. */
  Bottom: 'bottom',
  /** Refers to the left edge, vertically centered. */
  Left: 'left',
  /** Refers to the right edge, vertically centered. */
  Right: 'right',
  /** Refers to the dead center. */
  Center: 'center',
} as const;

export type AbsolutePositionPreset = (typeof AbsolutePositionPreset)[keyof typeof AbsolutePositionPreset];

export interface AbsoluteInsetOverrides {
  top?: SizeValue;
  right?: SizeValue;
  bottom?: SizeValue;
  left?: SizeValue;
}

export type AbsolutePosition = AbsolutePositionPreset | AbsoluteInsetOverrides;

// =============================================================================
// Internal resolvers
// =============================================================================

function toCss(v: SizeValue): string {
  return typeof v === 'number' ? `${v}px` : v;
}

// =============================================================================
// Grouped namespace export
// =============================================================================

export const CssExtensions = {
  toCss,
} as const;
