import { PopMotion } from '../../../foundation/styles';

/** Contains the classes of the tour's parts; the button entries fit the kit's `Button` to the panel. */
export const TourPopoverClass = {
  Scrim: 'pointer-events-auto fixed z-overlay bg-shade-55',
  Highlight: 'pointer-events-none fixed z-overlay rounded-lg border-2 border-primary ring-2 ring-popover',
  Panel: [
    'z-popover w-72 max-w-[calc(100vw-1.5rem)] rounded-md border border-border bg-popover p-4',
    'text-popover-foreground shadow-lg outline-hidden',
    PopMotion.Own,
  ].join(' '),
  Title: 'text-sm font-semibold',
  Description: 'text-sm text-muted-foreground',
  Hint: 'mt-2 text-xs font-semibold text-primary-soft-foreground',
  Action: 'h-auto min-h-7 rounded-md px-2.5 py-1 font-semibold focus-visible:ring-offset-popover disabled:opacity-45',
  Next: 'hover:bg-primary active:bg-primary',
  Back: 'border-border bg-background text-popover-foreground hover:bg-muted active:bg-muted',
  Skip: [
    'h-auto rounded-md px-0 font-normal text-muted-foreground focus-visible:ring-offset-popover',
    'hover:bg-transparent hover:text-popover-foreground active:bg-transparent active:text-popover-foreground',
  ].join(' '),
} as const;
