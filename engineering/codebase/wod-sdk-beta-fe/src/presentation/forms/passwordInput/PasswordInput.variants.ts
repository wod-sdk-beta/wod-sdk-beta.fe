import { CoarseHitArea, tv } from '../../../foundation/styles';

/** Styles the reveal button inside the end of the field. */
export const passwordInputToggleVariants = tv({
  base: 'absolute end-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded text-muted-foreground hover:bg-muted active:bg-muted disabled:opacity-50',
  variants: {
    /* A 44px hit area around the button under a coarse pointer; the dense `xs` field keeps its own height. */
    hasHitArea: { true: CoarseHitArea.After },
  },
});
