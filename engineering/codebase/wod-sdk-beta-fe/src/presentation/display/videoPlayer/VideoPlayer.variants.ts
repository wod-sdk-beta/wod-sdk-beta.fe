import { FocusRing } from '../../../foundation/styles';

/** Contains the classes of the video player's parts. */
export const VideoPlayerClass = {
  /** The frame around the video and its controls. */
  Root: `group relative overflow-hidden rounded-md bg-black text-white shadow-md ${FocusRing.Ring}`,
  /** The video itself. */
  Video: 'h-full w-full bg-black',
  /** The full-frame play button shown while paused. */
  BigPlay:
    'absolute inset-0 grid place-items-center bg-shade-30 transition-opacity hover:bg-shade-40 active:bg-shade-40',
  /** The disc inside the full-frame play button. */
  BigPlayGlyph: 'grid h-16 w-16 place-items-center rounded-full bg-frost-90 text-foreground shadow-lg',
  /** The controls bar over the foot of the video. */
  Controls:
    'absolute inset-x-0 bottom-0 flex items-center gap-2 bg-gradient-to-t from-shade-80 to-transparent px-3 pb-2 pt-6 transition-opacity',
  /** The bar while it shows and while it has faded out. */
  ControlsShown: 'opacity-100',
  ControlsHidden: 'opacity-0',
  /** The play / pause toggle of the bar. */
  PlayToggle:
    'inline-flex h-8 w-8 items-center justify-center rounded-full bg-frost-20 text-white hover:bg-frost-30 active:bg-frost-30',
  /** Every other icon button of the bar. */
  IconButton:
    'inline-flex h-7 w-7 items-center justify-center rounded text-frost-80 hover:bg-frost-20 active:bg-frost-20 hover:text-white active:text-white',
  /** The playback-rate picker. */
  Speed: 'h-7 rounded-sm border border-frost-20 bg-shade-40 px-1 text-xs pointer-coarse:text-base',
} as const;
