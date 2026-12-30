import type { ControlSize } from '../../../foundation/styles';

/** Contains the circle's dimensions per size. */
export const RadioSizeClass: Readonly<Record<ControlSize, string>> = {
  sm: 'h-4 w-4',
  md: 'h-5 w-5',
  lg: 'h-6 w-6',
};

/** Contains the drawn circle: the dot's gate, the checked border, the read-only fill and the focus ring. */
export const RadioVisualClass = [
  'pointer-events-none grid h-full w-full place-items-center rounded-full border border-input bg-background transition-colors',
  'peer-checked:border-primary-soft-foreground peer-data-[readonly]:bg-muted',
  /* `peer-checked:` cannot reach descendants, so a child selector on this peer gates the dot. */
  '[&>span]:opacity-0 peer-checked:[&>span]:opacity-100',
  'peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-1',
  'peer-disabled:opacity-50',
].join(' ');
