import { CornerPosition } from '../../../foundation/styles';

/** Contains the corner each position pins the badge to, pulled outward in either writing direction. */
export const BadgeOverlayPositionClass: Readonly<Record<CornerPosition, string>> = {
  [CornerPosition.TopEnd]: 'top-0 end-0 -translate-y-1/2 ltr:translate-x-1/2 rtl:-translate-x-1/2',
  [CornerPosition.TopStart]: 'top-0 start-0 -translate-y-1/2 ltr:-translate-x-1/2 rtl:translate-x-1/2',
  [CornerPosition.BottomEnd]: 'bottom-0 end-0 translate-y-1/2 ltr:translate-x-1/2 rtl:-translate-x-1/2',
  [CornerPosition.BottomStart]: 'bottom-0 start-0 translate-y-1/2 ltr:-translate-x-1/2 rtl:translate-x-1/2',
};
