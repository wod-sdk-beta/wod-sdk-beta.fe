import { FocusRing } from '../../../foundation/styles';

/** Contains the classes of the audio player's parts. */
export const AudioPlayerClass = {
  /** The player box. */
  Root: `flex items-center gap-3 rounded-md border border-border bg-card p-2 text-card-foreground shadow-sm ${FocusRing.Ring}`,
  /** The box in the dense layout. */
  Compact: 'gap-2 p-1.5',
  /** The round play / pause toggle. */
  PlayToggle: `inline-flex shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors hover:bg-primary/90 active:bg-primary/90 ${FocusRing.Ring}`,
  /** The toggle's box in each layout. */
  PlayToggleRegular: 'h-9 w-9',
  PlayToggleCompact: 'h-7 w-7',
  /** A time readout beside the scrubber. */
  Time: 'shrink-0 text-xs tabular-nums text-muted-foreground',
  /** The mute toggle. */
  Mute: 'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded text-muted-foreground hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground',
  /** The playback-rate picker. */
  Speed: 'h-7 rounded-sm border border-input bg-background px-1 text-xs pointer-coarse:text-base',
} as const;
