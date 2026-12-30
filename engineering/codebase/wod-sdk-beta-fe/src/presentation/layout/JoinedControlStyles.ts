import { Orientation } from '../../foundation/styles';

/** Contains the classes of controls joined into one box: the group takes the focus ring, the focused one rises. */
export const JoinedControlClass =
  'inline-flex w-full rounded-md [&>*]:rounded-none ' +
  '[&:has(>*:focus-visible)]:ring-2 [&:has(>*:focus-visible)]:ring-ring ' +
  '[&>*:focus-visible]:z-10 [&>*:focus-visible]:relative [&>*:focus-visible]:ring-0';

/** Contains the classes that weld neighbours along each axis: one shared border, rounded outer ends only. */
export const JoinedControlWeldClass: Record<Orientation, string> = {
  [Orientation.Horizontal]:
    'flex-row [&>*:first-child]:rounded-s-md [&>*:last-child]:rounded-e-md [&>*:not(:first-child)]:-ms-px',
  [Orientation.Vertical]:
    'flex-col [&>*:first-child]:rounded-t-md [&>*:last-child]:rounded-b-md [&>*:not(:first-child)]:-mt-px',
};
