import { tv } from '../../../foundation/styles';
import { ReadOnlyHandleLook } from '../ReadOnlyTrackStyles';

/** Contains the square and handle classes of the colour area. */
export const colorAreaVariants = tv({
  slots: {
    root: 'relative aspect-square w-full touch-none select-none rounded-md border border-border focus-within:outline-hidden focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2',
    thumb:
      'absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md ring-1 ring-shade-20',
  },
  variants: {
    isDisabled: {
      true: { root: 'pointer-events-none opacity-50' },
    },
    /* The square holds the focus of its two hidden sliders, so its read-only ring is a `focus-within` one. */
    isReadOnly: {
      true: {
        root: 'cursor-default focus-within:ring-1 focus-within:ring-muted-foreground',
        thumb: ReadOnlyHandleLook,
      },
    },
  },
});
