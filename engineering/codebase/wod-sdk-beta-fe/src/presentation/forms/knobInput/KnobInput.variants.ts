import { FocusRing, tv, type ColorTone, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Contains the dial and readout classes of the knob. */
export const knobInputVariants = tv({
  slots: {
    root: `relative inline-flex select-none items-center justify-center rounded-full ${FocusRing.Ring}`,
    readout: 'absolute inset-0 grid place-items-center text-[10px] font-medium tabular-nums text-foreground',
  },
  variants: {
    tone: {
      primary: { root: 'text-primary' },
      neutral: { root: 'text-muted-foreground' },
      danger: { root: 'text-destructive' },
      success: { root: 'text-success' },
      warning: { root: 'text-warning' },
    },
    isDisabled: {
      true: { root: 'cursor-not-allowed opacity-50' },
      false: { root: 'cursor-grab active:cursor-grabbing' },
    },
    /* After `tone`: a locked dial reads muted, whatever its accent. */
    isReadOnly: {
      true: {
        root: 'cursor-default text-muted-foreground active:cursor-default focus-visible:ring-1 focus-visible:ring-muted-foreground',
        readout: 'text-muted-foreground',
      },
    },
  },
});

/* Compile-time lock: the tone axis is exactly `ColorTone`. */
const _assertKnobTone: AssertExact<ColorTone, NonNullable<VariantProps<typeof knobInputVariants>['tone']>> = true;
void _assertKnobTone;
