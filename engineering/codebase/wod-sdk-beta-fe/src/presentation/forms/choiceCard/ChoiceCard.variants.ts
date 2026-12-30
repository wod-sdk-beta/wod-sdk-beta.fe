import type { ControlSize } from '../../../foundation/styles';

/** Contains the card's padding and type size per size. */
export const ChoiceCardSizeClass: Readonly<Record<ControlSize, string>> = {
  sm: 'p-3 text-xs',
  md: 'p-4 text-sm',
  lg: 'p-5 text-base',
};

/** Contains the icon's pixel size per card size. */
export const ChoiceCardIconSize: Readonly<Record<ControlSize, number>> = { sm: 16, md: 18, lg: 20 };
