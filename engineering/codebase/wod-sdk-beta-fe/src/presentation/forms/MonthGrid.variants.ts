import { FocusRing, tv } from '../../foundation/styles';
import { GridCellHoverClass } from './CalendarStyles';

/** Contains the look of one day cell; a calendar's own classes go in `class`, which wins a conflict. */
export const monthGridDayVariants = tv({
  base: ['grid h-9 w-9 place-items-center text-sm transition-colors', GridCellHoverClass, FocusRing.Ring],
  variants: {
    isOutOfMonth: { true: 'text-muted-foreground/60' },
    isDisabled: { true: 'pointer-events-none opacity-40' },
  },
});
