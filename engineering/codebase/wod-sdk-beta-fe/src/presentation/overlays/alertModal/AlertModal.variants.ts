import { cn, FocusRing } from '../../../foundation/styles';

/** @internal The classes both footer buttons share. */
const ButtonClass = cn(
  'inline-flex h-9 items-center justify-center rounded-md px-4 text-sm font-medium transition-colors',
  FocusRing.Ring,
);

/** Contains the classes of the confirming button. */
export const AlertModalActionClass = cn(
  ButtonClass,
  'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/90',
);

/** Contains the classes of the dismissing button. */
export const AlertModalCancelClass = cn(
  ButtonClass,
  'border border-border bg-background text-foreground hover:bg-muted active:bg-muted',
);
