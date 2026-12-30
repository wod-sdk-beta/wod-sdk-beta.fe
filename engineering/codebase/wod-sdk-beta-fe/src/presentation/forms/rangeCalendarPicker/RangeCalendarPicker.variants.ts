import { tv } from '../../../foundation/styles';
import { SelectedDayClass } from '../CalendarStyles';

/* Every filled day restates its hovers, so the grid's own hover never clears the fill. */
/** Contains the look of a day in the range calendar: the two ends, the days between and the rest. */
export const rangeDayVariants = tv({
  variants: {
    isRounded: { true: 'rounded-sm' },
    /* Today's outline, on a day that is no end of the range. */
    isMarkedToday: { true: 'border border-border' },
    /* A hover a step deeper than the soft fill: it reads against the range without competing with the ends. */
    isBetween: {
      true: 'bg-primary-soft text-primary-soft-foreground hover:bg-primary/25 active:bg-primary/25 hover:text-primary-soft-foreground active:text-primary-soft-foreground',
    },
    isStart: { true: [SelectedDayClass, 'rounded-s-sm'] },
    isEnd: { true: [SelectedDayClass, 'rounded-e-sm'] },
  },
});
