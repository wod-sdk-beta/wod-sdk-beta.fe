import type { ControlSize } from '../../../foundation/styles';

/** Contains the track's dimensions per size. */
export const SwitchTrackClass: Readonly<Record<ControlSize, string>> = {
  sm: 'h-4 w-7',
  md: 'h-5 w-9',
  lg: 'h-6 w-11',
};

/** Contains the thumb's dimensions per size. */
export const SwitchThumbClass: Readonly<Record<ControlSize, string>> = {
  sm: 'h-3 w-3',
  md: 'h-4 w-4',
  lg: 'h-5 w-5',
};

/** Contains the thumb's travel to the track's end per size; `peer-checked:` reaches it only through the track. */
export const SwitchTravelClass: Readonly<Record<ControlSize, string>> = {
  sm: 'peer-checked:[&>span]:translate-x-3 rtl:peer-checked:[&>span]:-translate-x-3',
  md: 'peer-checked:[&>span]:translate-x-4 rtl:peer-checked:[&>span]:-translate-x-4',
  lg: 'peer-checked:[&>span]:translate-x-5 rtl:peer-checked:[&>span]:-translate-x-5',
};

/** Contains the read-only look: a muted, outlined track, a grey checked fill and the neutral ring. */
export const SwitchReadOnlyClass =
  'bg-muted inset-ring inset-ring-input peer-checked:bg-muted-foreground peer-focus-visible:ring-1 peer-focus-visible:ring-muted-foreground';
