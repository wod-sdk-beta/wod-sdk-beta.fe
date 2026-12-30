import { Size, type ControlSize } from '../../../foundation/styles';

/** Contains the classes of a cell at each size; `sm` takes the `md` square under a coarse pointer (44 x 44px). */
export const PinInputCellSizeClass: Readonly<Record<ControlSize, string>> = {
  [Size.Sm]: 'h-9 w-9 text-base pointer-coarse:size-11',
  [Size.Md]: 'h-11 w-11 text-lg',
  [Size.Lg]: 'h-14 w-14 text-2xl',
};
