import { FocusRing } from '../../../foundation/styles';

/** Contains the classes of the pill, before its state. */
export const VersionPillClass =
  'inline-flex max-w-full shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 font-mono text-xs font-medium leading-4';

/** Contains the classes of the pill while the tab runs the served release. */
export const VersionPillCurrentClass = 'bg-muted text-muted-foreground';

/** Contains the classes of the pill while it offers the reload to a newer release. */
export const VersionPillStaleClass = [
  'bg-warning-soft text-warning-soft-foreground transition-colors hover:bg-warning/20 active:bg-warning/20',
  'motion-reduce:transition-none',
  FocusRing.Ring,
];
