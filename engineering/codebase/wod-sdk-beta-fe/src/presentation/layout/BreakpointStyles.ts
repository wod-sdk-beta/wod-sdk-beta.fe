import type { Breakpoint } from '../../foundation/device';

/** Contains the class that hides an element below a breakpoint, each written out for Tailwind. */
export const HiddenBelowClass: Record<Breakpoint, string> = {
  sm: 'max-sm:hidden',
  md: 'max-md:hidden',
  lg: 'max-lg:hidden',
  xl: 'max-xl:hidden',
  '2xl': 'max-2xl:hidden',
};

/** Contains the class that hides an element from a breakpoint up, each written out for Tailwind. */
export const HiddenFromClass: Record<Breakpoint, string> = {
  sm: 'sm:hidden',
  md: 'md:hidden',
  lg: 'lg:hidden',
  xl: 'xl:hidden',
  '2xl': '2xl:hidden',
};
