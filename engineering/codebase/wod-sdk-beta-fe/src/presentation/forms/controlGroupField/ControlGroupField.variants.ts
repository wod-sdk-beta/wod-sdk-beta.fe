import { Orientation, tv, type AssertExact, type VariantProps } from '../../../foundation/styles';

/** Contains the layout of a labelled group: the root row, its muted label and the box of controls. */
export const controlGroupVariants = tv({
  slots: {
    root: 'py-2 first:pt-0',
    label: 'text-sm text-muted-foreground',
    content: 'flex items-center gap-2',
  },
  variants: {
    orientation: {
      [Orientation.Horizontal]: { root: 'flex min-h-10 items-center justify-between gap-4' },
      [Orientation.Vertical]: { root: 'flex flex-col gap-1.5', content: 'flex-wrap' },
    },
    /* The hairline to the next group, which the last one skips. */
    divided: { true: { root: '[&:not(:last-child)]:border-b [&:not(:last-child)]:border-border' } },
  },
  defaultVariants: {
    orientation: Orientation.Horizontal,
    divided: true,
  },
});

export type ControlGroupFieldVariants = VariantProps<typeof controlGroupVariants>;

/* A compile-time lock: the layout covers every orientation. */
const _assertOrientation: AssertExact<Orientation, NonNullable<ControlGroupFieldVariants['orientation']>> = true;
void _assertOrientation;
