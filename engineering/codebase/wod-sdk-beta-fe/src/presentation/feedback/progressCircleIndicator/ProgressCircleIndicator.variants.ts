import { Tone, type ColorTone } from '../../../foundation/styles';

/** Contains the ring colour of each tone. */
export const ProgressCircleToneClass: Readonly<Record<ColorTone, string>> = {
  [Tone.Primary]: 'text-primary',
  [Tone.Success]: 'text-success',
  [Tone.Warning]: 'text-warning',
  [Tone.Danger]: 'text-destructive',
  [Tone.Neutral]: 'text-muted-foreground',
};
