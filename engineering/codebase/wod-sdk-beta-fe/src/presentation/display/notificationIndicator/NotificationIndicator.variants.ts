import { Size, Tone, type CompactSize } from '../../../foundation/styles';

/** Contains the classes of the dot, before its tone and size. */
export const NotificationIndicatorDotClass =
  'inline-flex rounded-full ring-2 ring-background forced-colors:bg-[Highlight]';

/** Contains the dot's fill per tone. */
export const NotificationIndicatorToneClass: Readonly<Record<Tone, string>> = {
  [Tone.Danger]: 'bg-destructive',
  [Tone.Success]: 'bg-success',
  [Tone.Warning]: 'bg-warning',
  [Tone.Info]: 'bg-info',
  [Tone.Primary]: 'bg-primary',
  [Tone.Neutral]: 'bg-muted-foreground',
};

/** Contains the pulse ring's fill per tone, written in full so Tailwind sees each `after:bg-*` class. */
export const NotificationIndicatorPulseToneClass: Readonly<Record<Tone, string>> = {
  [Tone.Danger]: 'after:bg-destructive',
  [Tone.Success]: 'after:bg-success',
  [Tone.Warning]: 'after:bg-warning',
  [Tone.Info]: 'after:bg-info',
  [Tone.Primary]: 'after:bg-primary',
  [Tone.Neutral]: 'after:bg-muted-foreground',
};

/** Contains the dot's diameter per size. */
export const NotificationIndicatorSizeClass: Readonly<Record<CompactSize, string>> = {
  [Size.Xs]: 'h-1.5 w-1.5',
  [Size.Sm]: 'h-2 w-2',
  [Size.Md]: 'h-2.5 w-2.5',
};

/** Contains the classes of the pulse ring, before its fill. */
export const NotificationIndicatorPulseClass =
  'relative after:absolute after:inset-0 after:animate-ping after:rounded-full after:opacity-75 after:content-[""]';
