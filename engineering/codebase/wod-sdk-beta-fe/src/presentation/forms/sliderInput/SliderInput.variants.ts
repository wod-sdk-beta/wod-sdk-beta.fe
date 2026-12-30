import { tv, type ControlSize, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/* Literal class strings: Tailwind's scanner misses an interpolated arbitrary variant. */

/** Contains the track and thumb classes of the slider. */
export const sliderInputVariants = tv({
  base: [
    'w-full appearance-none bg-transparent disabled:cursor-not-allowed disabled:opacity-50',
    '[&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-muted',
    '[&::-webkit-slider-thumb]:mt-[-6px] [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-primary [&::-webkit-slider-thumb]:bg-background',
    '[&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-muted',
    '[&::-moz-range-thumb]:h-4 [&::-moz-range-thumb]:w-4 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-2 [&::-moz-range-thumb]:border-primary [&::-moz-range-thumb]:bg-background',
    'focus-visible:outline-hidden focus-visible:[&::-webkit-slider-thumb]:ring-2 focus-visible:[&::-webkit-slider-thumb]:ring-ring',
    'focus-visible:[&::-moz-range-thumb]:ring-2 focus-visible:[&::-moz-range-thumb]:ring-ring',
  ],
  variants: {
    size: {
      sm: '[&::-webkit-slider-runnable-track]:h-1 [&::-moz-range-track]:h-1',
      md: '[&::-webkit-slider-runnable-track]:h-1.5 [&::-moz-range-track]:h-1.5',
      lg: '[&::-webkit-slider-runnable-track]:h-2 [&::-moz-range-track]:h-2',
    },
    isReadOnly: {
      true: [
        'cursor-default [&::-webkit-slider-thumb]:border-muted-foreground [&::-moz-range-thumb]:border-muted-foreground',
        'focus-visible:[&::-webkit-slider-thumb]:ring-1 focus-visible:[&::-webkit-slider-thumb]:ring-muted-foreground',
        'focus-visible:[&::-moz-range-thumb]:ring-1 focus-visible:[&::-moz-range-thumb]:ring-muted-foreground',
      ],
    },
  },
});

/* Compile-time lock: the size axis is exactly `ControlSize`. */
const _assertSliderSize: AssertExact<ControlSize, NonNullable<VariantProps<typeof sliderInputVariants>['size']>> = true;
void _assertSliderSize;
