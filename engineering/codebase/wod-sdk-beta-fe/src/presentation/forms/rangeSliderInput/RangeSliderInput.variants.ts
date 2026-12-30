import { FocusRing, tv, type ControlSize, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';
import { ReadOnlyHandleLook, ReadOnlyTrackLook } from '../ReadOnlyTrackStyles';

/** Contains the root, track, fill and thumb classes of the range slider. */
export const rangeSliderInputVariants = tv({
  slots: {
    root: 'relative flex h-5 w-full touch-none select-none items-center',
    track: 'relative w-full grow overflow-hidden rounded-full bg-muted',
    fill: 'absolute inset-y-0 bg-primary',
    thumb: `absolute top-1/2 block -translate-y-1/2 rounded-full border-2 border-primary bg-background shadow-sm ${FocusRing.Ring}`,
  },
  variants: {
    size: {
      sm: { track: 'h-1' },
      md: { track: 'h-1.5' },
      lg: { track: 'h-2' },
    },
    isDisabled: {
      true: { root: 'cursor-not-allowed opacity-50', thumb: 'cursor-not-allowed' },
      false: { root: 'cursor-pointer', thumb: 'cursor-grab active:cursor-grabbing' },
    },
    isReadOnly: {
      true: {
        root: 'cursor-default',
        fill: 'bg-muted-foreground',
        thumb: `active:cursor-default ${ReadOnlyTrackLook} ${ReadOnlyHandleLook}`,
      },
    },
  },
});

/* Compile-time lock: the size axis is exactly `ControlSize`. */
const _assertRangeSliderSize: AssertExact<
  ControlSize,
  NonNullable<VariantProps<typeof rangeSliderInputVariants>['size']>
> = true;
void _assertRangeSliderSize;
