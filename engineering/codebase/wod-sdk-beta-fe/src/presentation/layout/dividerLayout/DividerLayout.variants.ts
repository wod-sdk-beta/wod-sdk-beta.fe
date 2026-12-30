import { tv, type Orientation, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Provides the rule of a `DividerLayout`: a top border across, or a start border that stretches down. */
export const dividerVariants = tv({
  base: 'border-border',
  variants: {
    orientation: {
      horizontal: 'w-full border-t',
      vertical: 'self-stretch border-s',
    },
  },
  defaultVariants: {
    orientation: 'horizontal',
  },
});

/* Compile-time lock: enum values and tv variant keys are the same sets. */
const _assertDividerOrientation: AssertExact<
  Orientation,
  NonNullable<VariantProps<typeof dividerVariants>['orientation']>
> = true;
void _assertDividerOrientation;
