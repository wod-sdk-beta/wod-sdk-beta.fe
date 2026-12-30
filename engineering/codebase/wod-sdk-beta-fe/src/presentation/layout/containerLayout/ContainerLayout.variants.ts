import { tv, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines the max-width preset of a `ContainerLayout`. */
export const ContainerLayoutSize = {
  /** Refers to the small screen max-width. */
  Sm: 'sm',
  /** Refers to the medium screen max-width. */
  Md: 'md',
  /** Refers to the large screen max-width. */
  Lg: 'lg',
  /** Refers to the extra-large screen max-width. */
  Xl: 'xl',
  /** Refers to the 2x extra-large screen max-width. */
  Xxl: '2xl',
  /** Refers to an unconstrained (full) max-width. */
  Full: 'full',
} as const;

export type ContainerLayoutSize = (typeof ContainerLayoutSize)[keyof typeof ContainerLayoutSize];

/** Provides the centered column of a `ContainerLayout`. */
export const containerVariants = tv({
  base: 'mx-auto w-full px-4',
  variants: {
    size: {
      sm: 'max-w-screen-sm',
      md: 'max-w-screen-md',
      lg: 'max-w-screen-lg',
      xl: 'max-w-screen-xl',
      '2xl': 'max-w-screen-2xl',
      full: 'max-w-full',
    },
  },
  defaultVariants: {
    size: 'lg',
  },
});

/* Compile-time lock: enum values and tv variant keys are the same sets. */
const _assertContainerSize: AssertExact<
  ContainerLayoutSize,
  NonNullable<VariantProps<typeof containerVariants>['size']>
> = true;
void _assertContainerSize;
