import { Shape, Size, tv, Tone, type ControlSize, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines the classes of a tag per tone, size and shape. */
export const tagVariants = tv({
  base: 'inline-flex items-center rounded-md border border-border bg-card font-medium text-card-foreground',
  variants: {
    variant: {
      neutral: '',
      primary: 'border-transparent bg-primary-soft text-primary-soft-foreground',
      success: 'border-transparent bg-success-soft text-success-soft-foreground',
      warning: 'border-transparent bg-warning-soft text-warning-soft-foreground',
      danger: 'border-transparent bg-destructive-soft text-destructive-soft-foreground',
      info: 'border-transparent bg-info-soft text-info-soft-foreground',
    },
    size: {
      sm: 'gap-1 px-2 py-0.5 text-xs',
      md: 'h-7 gap-1.5 px-2.5 text-xs',
      lg: 'h-8 gap-1.5 px-3 text-sm',
    },
    shape: {
      default: '',
      pill: 'rounded-full',
    },
  },
  defaultVariants: {
    variant: Tone.Neutral,
    size: Size.Sm,
    shape: Shape.Default,
  },
});

/** Contains the classes of the 16px close button, whose invisible 44px square takes a coarse pointer's tap. */
export const TagCloseClass = [
  '-me-1 inline-flex h-4 w-4 items-center justify-center rounded-sm text-muted-foreground',
  'hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground',
  'focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring',
  'pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:top-1/2',
  'pointer-coarse:after:left-1/2 pointer-coarse:after:size-11 pointer-coarse:after:-translate-1/2',
];

// Fails the typecheck when a value set and the recipe's keys drift apart.
const _assertTagVariant: AssertExact<Tone, NonNullable<VariantProps<typeof tagVariants>['variant']>> = true;
const _assertTagShape: AssertExact<
  Extract<Shape, typeof Shape.Default | typeof Shape.Pill>,
  NonNullable<VariantProps<typeof tagVariants>['shape']>
> = true;
const _assertTagSize: AssertExact<ControlSize, NonNullable<VariantProps<typeof tagVariants>['size']>> = true;
void _assertTagVariant;
void _assertTagShape;
void _assertTagSize;
