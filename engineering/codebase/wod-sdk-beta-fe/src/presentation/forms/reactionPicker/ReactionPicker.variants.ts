import type { Size } from '../../../foundation/styles';

/** Contains a button's dimensions and glyph size per size. */
export const ReactionSizeClass: Readonly<Record<Extract<Size, typeof Size.Sm | typeof Size.Md>, string>> = {
  sm: 'h-7 w-7 text-base',
  md: 'h-8 w-8 text-lg',
};
