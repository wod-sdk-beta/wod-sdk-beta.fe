import { tv, type Padding, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Provides the top and bottom padding of the `Section` band. */
export const sectionVariants = tv({
  base: 'w-full',
  variants: {
    paddingY: {
      none: 'py-0',
      sm: 'py-6',
      md: 'py-10',
      lg: 'py-16',
      xl: 'py-24',
    },
  },
  defaultVariants: {
    paddingY: 'md',
  },
});

/* Compile-time lock: enum values and tv variant keys are the same sets. */
const _assertSectionPaddingY: AssertExact<
  Extract<Padding, typeof Padding.None | typeof Padding.Sm | typeof Padding.Md | typeof Padding.Lg | typeof Padding.Xl>,
  NonNullable<VariantProps<typeof sectionVariants>['paddingY']>
> = true;
void _assertSectionPaddingY;
