import { Size, type CompactSize } from '../../../foundation/styles';

/** Contains the type size of a label per size. */
export const LabelTextSizeClass: Readonly<Record<CompactSize, string>> = {
  [Size.Xs]: 'text-xs',
  [Size.Sm]: 'text-sm',
  [Size.Md]: 'text-sm',
};
