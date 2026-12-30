import { Orientation, tv } from '../../../foundation/styles';

/** The group's box: attached children share one frame with collapsed inner radii, detached ones keep a gap. */
export const buttonGroupVariants = tv({
  base: 'inline-flex',
  variants: {
    orientation: { [Orientation.Horizontal]: 'flex-row', [Orientation.Vertical]: 'flex-col' },
    isAttached: { true: '[&>*]:rounded-none', false: 'gap-2' },
  },
  compoundVariants: [
    {
      orientation: Orientation.Horizontal,
      isAttached: true,
      class: [
        '[&>*:first-child]:rounded-s-md [&>*:last-child]:rounded-e-md [&>*:not(:first-child)]:-ms-px',
        '[--coarse-hit-gap-x:0px]',
      ],
    },
    {
      orientation: Orientation.Vertical,
      isAttached: true,
      class: [
        '[&>*:first-child]:rounded-t-md [&>*:last-child]:rounded-b-md [&>*:not(:first-child)]:-mt-px',
        '[--coarse-hit-gap-y:0px]',
      ],
    },
    { orientation: Orientation.Horizontal, isAttached: false, class: '[--coarse-hit-gap-x:0.5rem]' },
    { orientation: Orientation.Vertical, isAttached: false, class: '[--coarse-hit-gap-y:0.5rem]' },
  ],
});
