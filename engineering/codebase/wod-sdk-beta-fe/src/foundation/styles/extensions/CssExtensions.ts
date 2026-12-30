import type { AbsolutePositionPreset } from '../enums/AbsolutePositionPreset';

/** A CSS length: a number is pixels, a string passes through. */
export type SizeValue = string | number;

/** Defines the insets of a freely positioned element; `start` and `end` follow the writing direction. */
export interface AbsoluteInsetOverrides {
  readonly top?: SizeValue;
  readonly end?: SizeValue;
  readonly bottom?: SizeValue;
  readonly start?: SizeValue;
}

/** Defines a position preset or explicit insets. */
export type AbsolutePosition = AbsolutePositionPreset | AbsoluteInsetOverrides;

function toCss(v: SizeValue): string {
  return typeof v === 'number' ? `${v}px` : v;
}

/** Groups the CSS value helpers. */
export const CssExtensions = {
  toCss,
} as const;
