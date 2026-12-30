import { tv } from '../../foundation/styles';

/** Contains the frame around the two columns. */
export const TimeColumnsClass =
  'flex gap-1 rounded-md border border-border bg-popover p-2 text-popover-foreground shadow-md';

/** Contains one scrolling column. */
export const TimeColumnClass = 'flex max-h-56 flex-col gap-0.5 overflow-y-auto outline-none';

/** Contains the look of one hour or minute cell. */
export const timeCellVariants = tv({
  base: 'grid h-8 w-12 shrink-0 place-items-center rounded-sm text-sm transition-colors hover:bg-primary/10 active:bg-primary/10 disabled:pointer-events-none disabled:opacity-40',
  variants: {
    isSelected: { true: 'bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/90' },
    isActive: { true: 'ring-1 ring-inset ring-ring' },
  },
});
