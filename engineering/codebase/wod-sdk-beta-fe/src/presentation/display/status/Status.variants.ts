import { Size, type CompactSize } from '../../../foundation/styles';

/** Contains the gap, type size and dot diameter per size. */
export const StatusSizeClass: Readonly<Record<CompactSize, { readonly wrapper: string; readonly dot: string }>> = {
  [Size.Xs]: { wrapper: 'gap-1.5 text-xs', dot: 'h-1.5 w-1.5' },
  [Size.Sm]: { wrapper: 'gap-1.5 text-sm', dot: 'h-2 w-2' },
  [Size.Md]: { wrapper: 'gap-2 text-sm', dot: 'h-2 w-2' },
};
