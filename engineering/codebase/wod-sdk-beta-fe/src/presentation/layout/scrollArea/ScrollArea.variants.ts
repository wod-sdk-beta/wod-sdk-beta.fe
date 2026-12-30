import { tv, type Axis, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Provides the scroll box of a `ScrollArea`. */
export const scrollAreaVariants = tv({
  base: 'relative',
  variants: {
    axis: {
      vertical: 'overflow-y-auto overflow-x-hidden',
      horizontal: 'overflow-x-auto overflow-y-hidden',
      both: 'overflow-auto',
    },
    hasAutoHideScrollbar: { true: 'scrollbar-auto-hide' },
  },
});

/* Compile-time lock: enum values and tv variant keys are the same sets. */
const _assertScrollAxis: AssertExact<Axis, NonNullable<VariantProps<typeof scrollAreaVariants>['axis']>> = true;
void _assertScrollAxis;
