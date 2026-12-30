import { tv } from '../../../foundation/styles';
import { SelectedDayClass } from '../CalendarStyles';

/** Contains the look of a day in the single-day calendar. */
export const calendarDayVariants = tv({
  base: 'rounded-sm',
  variants: {
    /* Today's outline, on a day that is not picked. */
    isMarkedToday: { true: 'border border-border' },
    isSelected: { true: SelectedDayClass },
  },
});
