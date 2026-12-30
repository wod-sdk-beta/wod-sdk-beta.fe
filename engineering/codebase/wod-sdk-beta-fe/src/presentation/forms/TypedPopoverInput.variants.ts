import { CoarseHitArea, FocusRing, tv } from '../../foundation/styles';

/** Contains the look of the button inside the end of the field that opens the panel. */
export const panelButtonVariants = tv({
  base: [
    'absolute end-1 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded text-muted-foreground',
    'transition-colors hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground disabled:opacity-50',
    FocusRing.Ring,
  ],
  variants: {
    /* A 44px hit area around the button under a coarse pointer; the dense `xs` field keeps its own height. */
    hasHitArea: { true: CoarseHitArea.After },
  },
});
