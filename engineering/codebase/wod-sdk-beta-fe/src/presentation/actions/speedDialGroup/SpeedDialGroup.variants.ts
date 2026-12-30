import { FocusRing, PopMotion, cn } from '../../../foundation/styles';
import { SpeedDialGroupDirection } from './SpeedDialGroupContext';

/** The place and flow of the action list, per direction. */
export const SpeedDialStackClass: Readonly<Record<SpeedDialGroupDirection, string>> = {
  [SpeedDialGroupDirection.Up]: 'flex-col-reverse bottom-full mb-3',
  [SpeedDialGroupDirection.Down]: 'flex-col top-full mt-3',
  [SpeedDialGroupDirection.Start]: 'flex-row-reverse top-1/2 -translate-y-1/2 end-full me-3',
  [SpeedDialGroupDirection.End]: 'flex-row top-1/2 -translate-y-1/2 start-full ms-3',
};

/** The action list: it fades as one and ramps its items' entry delay; a closing list delays none. */
export const SpeedDialListClass = cn(
  'group absolute flex',
  'motion-safe:data-[state=open]:animate-(--animate-fade-in)',
  'motion-safe:data-[state=closed]:animate-(--animate-fade-out)',
  'motion-reduce:animate-none',
  'motion-safe:group-data-[state=open]:[&>li:nth-child(2)]:[animation-delay:40ms]',
  'motion-safe:group-data-[state=open]:[&>li:nth-child(3)]:[animation-delay:80ms]',
  'motion-safe:group-data-[state=open]:[&>li:nth-child(4)]:[animation-delay:120ms]',
  'motion-safe:group-data-[state=open]:[&>li:nth-child(n+5)]:[animation-delay:160ms]',
);

/** Contains the classes of one action: its row, its button and its label pill. */
export const SpeedDialActionClass = {
  /** The row, which pops with the list's state. */
  Item: cn('flex items-center gap-2', PopMotion.Group),
  /** The round icon button. */
  Button: cn(
    'inline-flex h-10 w-10 items-center justify-center rounded-full bg-card text-card-foreground shadow-md',
    'transition-all hover:shadow-lg active:shadow-lg',
    FocusRing.Ring,
  ),
  /** The label pill beside the button. */
  Label: 'rounded-md bg-popover px-2 py-1 text-xs text-popover-foreground shadow',
} as const;

/** The trigger sits in the dial, so it drops the FAB's own fixed inset. */
export const SpeedDialTriggerClass = 'static !inset-auto !translate-x-0';
