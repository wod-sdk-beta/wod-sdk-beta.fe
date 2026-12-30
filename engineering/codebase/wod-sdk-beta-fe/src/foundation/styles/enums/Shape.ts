/** Defines the outline of a control, pill, avatar or swatch. */
export const Shape = {
  /** Refers to the component's own box, as wide as its content. */
  Default: 'default',
  /** Refers to a 1:1 box with the component's own corners. */
  Square: 'square',
  /** Refers to a 1:1 box with fully rounded corners. */
  Circle: 'circle',
  /** Refers to a text-width box with fully rounded ends. */
  Pill: 'pill',
} as const;

export type Shape = (typeof Shape)[keyof typeof Shape];
