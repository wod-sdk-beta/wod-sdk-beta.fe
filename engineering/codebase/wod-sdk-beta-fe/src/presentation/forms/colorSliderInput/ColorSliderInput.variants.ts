import { FocusRing, tv } from '../../../foundation/styles';
import { ReadOnlyHandleLook, ReadOnlyTrackLook } from '../ReadOnlyTrackStyles';

/** Contains the track and handle classes of a colour channel slider. */
export const colorSliderInputVariants = tv({
  slots: {
    root: 'relative inline-flex w-full select-none items-center',
    track: `relative h-3 w-full touch-none rounded-full ${FocusRing.Ring} focus-visible:ring-offset-2`,
    thumb:
      'absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-transparent shadow-md ring-1 ring-shade-20',
  },
  variants: {
    isDisabled: {
      true: { track: 'pointer-events-none opacity-50' },
    },
    isReadOnly: {
      true: { track: ReadOnlyTrackLook, thumb: ReadOnlyHandleLook },
    },
  },
});
