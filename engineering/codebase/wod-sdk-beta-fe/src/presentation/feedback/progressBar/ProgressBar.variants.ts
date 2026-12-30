import { Size, Tone, tv, type ColorTone, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

export const progressTrackVariants = tv({
  base: 'h-2 w-full overflow-hidden rounded-full bg-muted',
  variants: {
    size: {
      xs: 'h-0.5',
      sm: 'h-1',
      md: 'h-2',
      lg: 'h-3',
    },
  },
  defaultVariants: {
    size: Size.Md,
  },
});

export const progressFillVariants = tv({
  base: 'h-full rounded-full transition-[width] duration-300',
  variants: {
    tone: {
      primary: 'bg-primary',
      success: 'bg-success',
      warning: 'bg-warning',
      danger: 'bg-destructive',
      neutral: 'bg-muted-foreground',
    },
  },
  defaultVariants: {
    tone: Tone.Primary,
  },
});

/* Compile-time lock: the prop's value sets ≡ the tv axis keys (drift = type error). */
const _assertProgressSize: AssertExact<
  Exclude<Size, typeof Size.Xl>,
  NonNullable<VariantProps<typeof progressTrackVariants>['size']>
> = true;
const _assertProgressTone: AssertExact<
  ColorTone,
  NonNullable<VariantProps<typeof progressFillVariants>['tone']>
> = true;
void _assertProgressSize;
void _assertProgressTone;
