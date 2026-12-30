/** Defines the projection of a foreground gradient. */
export const GradientType = {
  /** Refers to a directional gradient. */
  Linear: 'linear',
  /** Refers to a center-out gradient. */
  Radial: 'radial',
} as const;

export type GradientType = (typeof GradientType)[keyof typeof GradientType];
