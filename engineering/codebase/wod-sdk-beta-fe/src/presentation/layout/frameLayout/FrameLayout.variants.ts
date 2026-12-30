import { surfaceVariants, tv, type Padding, type Radius, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines the fill of a `FrameLayout`. */
export const FrameLayoutSurface = {
  /** Refers to a raised card fill. */
  Card: 'card',
  /** Refers to a recessed muted fill. */
  Muted: 'muted',
  /** Refers to no fill. */
  Transparent: 'transparent',
} as const;

export type FrameLayoutSurface = (typeof FrameLayoutSurface)[keyof typeof FrameLayoutSurface];

/** The padding and radius classes of `SurfaceLayout`, which the frame shares. */
const { padding, radius } = surfaceVariants.variants;

/** Provides the bordered shell of a `FrameLayout`: a surface's padding and radius, without its recipes. */
export const frameLayoutVariants = tv({
  variants: {
    surface: {
      card: 'bg-card text-card-foreground',
      muted: 'bg-muted text-foreground',
      transparent: '',
    },
    padding: {
      none: '',
      sm: padding.sm,
      md: padding.md,
      lg: padding.lg,
      xl: padding.xl,
      '2xl': padding['2xl'],
    },
    radius: { ...radius, none: '' },
    hasBorder: { true: 'border border-border' },
  },
});

/* Compile-time lock: enum values and tv variant keys are the same sets. */
type FrameLayoutVariants = VariantProps<typeof frameLayoutVariants>;
const _assertFrameSurface: AssertExact<FrameLayoutSurface, NonNullable<FrameLayoutVariants['surface']>> = true;
const _assertFrameRadius: AssertExact<Radius, NonNullable<FrameLayoutVariants['radius']>> = true;
const _assertFramePadding: AssertExact<
  Exclude<Padding, typeof Padding.Xs>,
  NonNullable<FrameLayoutVariants['padding']>
> = true;
void _assertFrameSurface;
void _assertFrameRadius;
void _assertFramePadding;
