import { tv } from '../../foundation/styles';

/** Styles the focus ring a frame draws for the text field inside it, which draws no box of its own. */
export const frameRingVariants = tv({
  base: 'has-[input:focus-visible]:ring-2 has-[input:focus-visible]:ring-ring',
  variants: {
    isInvalid: { true: 'has-[input:focus-visible]:ring-destructive-soft-foreground' },
    isReadOnly: { true: 'has-[input:focus-visible]:ring-1 has-[input:focus-visible]:ring-muted-foreground' },
  },
});
