import { Size, type CompactSize } from '../../../foundation/styles';

/** Contains the text size of each step. */
export const TrendSizeClass: Readonly<Record<CompactSize, string>> = {
  [Size.Xs]: 'text-xs',
  [Size.Sm]: 'text-sm',
  [Size.Md]: 'text-base',
};
