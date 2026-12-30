import type { Breakpoint } from '../../../foundation/device';
import { Align, type InlineSide } from '../../../foundation/styles';

/** Defines the custom property the aside reads its width from, so the stacked layout can override it. */
export const AsideWidthVariable = '--two-column-aside-width';

/** Contains the class that gives the aside its width. */
export const AsideClass = 'shrink-0 w-(--two-column-aside-width)';

/** Contains the row of the panes from each breakpoint up, by the side of the aside; written out for Tailwind. */
export const RowClass: Record<InlineSide, Record<Breakpoint, string>> = {
  [Align.Start]: {
    sm: 'sm:flex-row',
    md: 'md:flex-row',
    lg: 'lg:flex-row',
    xl: 'xl:flex-row',
    '2xl': '2xl:flex-row',
  },
  [Align.End]: {
    sm: 'sm:flex-row-reverse',
    md: 'md:flex-row-reverse',
    lg: 'lg:flex-row-reverse',
    xl: 'xl:flex-row-reverse',
    '2xl': '2xl:flex-row-reverse',
  },
};

/** Contains the full width of the stacked aside below each breakpoint, over the width it takes from there up. */
export const StackedWidthClass: Record<Breakpoint, string> = {
  sm: 'max-sm:w-full',
  md: 'max-md:w-full',
  lg: 'max-lg:w-full',
  xl: 'max-xl:w-full',
  '2xl': 'max-2xl:w-full',
};
