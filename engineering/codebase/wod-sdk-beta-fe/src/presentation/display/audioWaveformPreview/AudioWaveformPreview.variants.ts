import { FocusRing } from '../../../foundation/styles';

/** Contains the classes of the waveform and its bars. */
export const AudioWaveformPreviewClass = {
  /** The SVG box. */
  Root: 'inline-block',
  /** The box while it seeks. */
  Seekable: `cursor-pointer rounded-sm ${FocusRing.Ring}`,
  /** A bar the playback has passed, and one it has not. */
  Played: 'fill-current',
  Unplayed: 'fill-current opacity-30',
} as const;
