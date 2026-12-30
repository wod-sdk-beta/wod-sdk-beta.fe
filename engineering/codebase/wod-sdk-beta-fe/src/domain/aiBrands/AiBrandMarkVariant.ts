/** Defines which artwork of a brand a mark draws. */
export const AiBrandMarkVariant = {
  /** Refers to the brand's own colors. */
  Color: 'color',
  /** Refers to one color, `currentColor`. */
  Mono: 'mono',
} as const;

export type AiBrandMarkVariant = (typeof AiBrandMarkVariant)[keyof typeof AiBrandMarkVariant];
