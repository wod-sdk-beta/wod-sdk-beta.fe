import { FocusRing, tv } from '../../../foundation/styles';
import { ReadOnlyHandleLook, ReadOnlyTrackLook } from '../ReadOnlyTrackStyles';

/** Contains the ring and handle classes of the hue wheel. */
export const colorWheelInputVariants = tv({
  slots: {
    root: `relative inline-block touch-none select-none rounded-full ${FocusRing.Ring}`,
    thumb:
      'pointer-events-none absolute h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md ring-1 ring-shade-30',
  },
  variants: {
    isDisabled: {
      true: { root: 'pointer-events-none opacity-50' },
    },
    isReadOnly: {
      true: { root: ReadOnlyTrackLook, thumb: ReadOnlyHandleLook },
    },
  },
});
