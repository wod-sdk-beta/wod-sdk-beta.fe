import { cn, FocusRing, tv } from '../../foundation/styles';
import { GridCellHoverClass, GridNavButtonClass } from './CalendarStyles';

/** Contains the classes of the button that turns a page, which dims once no page lies that way. */
export const PeriodNavButtonClass = cn(GridNavButtonClass, 'disabled:pointer-events-none disabled:opacity-40');

/** Contains the look of one month or year cell. */
export const periodCellVariants = tv({
  base: ['h-9 w-16 rounded-md text-sm transition-colors', GridCellHoverClass, FocusRing.Ring],
  variants: {
    isOutside: { true: 'text-muted-foreground/60' },
    isCurrent: { true: 'font-semibold text-primary-soft-foreground' },
    isSelected: {
      true: 'bg-primary text-primary-foreground hover:bg-primary active:bg-primary hover:text-primary-foreground active:text-primary-foreground',
    },
    isDisabled: { true: 'pointer-events-none opacity-40' },
  },
});
