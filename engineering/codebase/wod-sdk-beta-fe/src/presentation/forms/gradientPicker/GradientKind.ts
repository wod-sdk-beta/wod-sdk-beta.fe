import { GradientType } from '../../../domain/color';

/** Defines the geometry of a CSS gradient: the domain's two projections and the conic sweep. */
export const GradientKind = {
  ...GradientType,
  /** Refers to a sweep around the centre. */
  Conic: 'conic',
} as const;

export type GradientKind = (typeof GradientKind)[keyof typeof GradientKind];
