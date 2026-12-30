import { tv, type AssertExact, type VariantProps } from '../../../foundation/styles';
import { inputBaseVariants, type InputSize } from '../InputStyles';

/** Contains the look of a picker's trigger: a text input's box, with its value and its icon at the two ends. */
export const selectTriggerVariants = tv({
  extend: inputBaseVariants,
  base: 'items-center justify-between gap-2 data-[state=open]:border-border-strong',
  variants: {
    size: {
      xs: 'gap-1.5',
      sm: '',
      md: '',
      lg: '',
    },
  },
});

export type SelectPickerTriggerVariants = VariantProps<typeof selectTriggerVariants>;

const _assertSelectSize: AssertExact<InputSize, NonNullable<SelectPickerTriggerVariants['size']>> = true;
void _assertSelectSize;

/** Contains the chevron and spinner size per trigger size. */
export const SelectIconClass: Record<InputSize, string> = {
  xs: 'size-3',
  sm: 'size-3.5',
  md: 'size-4',
  lg: 'size-5',
};

/** Contains the clear button's distance from the end: the trigger's padding, its chevron and the divider. */
export const SelectClearOffsetClass: Record<InputSize, string> = {
  xs: 'end-[35px]',
  sm: 'end-[37px]',
  md: 'end-[41px]',
  lg: 'end-[49px]',
};
