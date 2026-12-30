import type { ColorTone, ControlSize } from '../../../foundation/styles';

/** Contains the mark's pixel size per size. */
export const RatingIconSize: Readonly<Record<ControlSize, number>> = { sm: 16, md: 20, lg: 28 };

/** Contains the fill colour per tone. */
export const RatingToneClass: Readonly<Record<ColorTone, string>> = {
  primary: 'text-primary',
  neutral: 'text-foreground',
  danger: 'text-destructive',
  success: 'text-success',
  warning: 'text-warning',
};

/** Contains one mark's box, which draws the ring of its focused radio. */
export const RatingMarkClass =
  'relative inline-flex rounded-sm has-[:focus-visible]:outline-hidden has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring';
