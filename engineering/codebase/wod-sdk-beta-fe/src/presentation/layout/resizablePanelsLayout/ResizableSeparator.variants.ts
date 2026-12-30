import { CoarseHitArea, FocusRing, tv, type Orientation, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Provides the rule a `ResizableSeparator` draws, by the axis of the split it divides. */
export const resizableSeparatorVariants = tv({
  base: ['relative flex shrink-0 items-center justify-center bg-border transition-colors', FocusRing.Ring],
  variants: {
    orientation: {
      horizontal: 'w-1 cursor-col-resize hover:bg-border-strong active:bg-border-strong data-[dragging]:bg-primary',
      vertical: 'h-1 cursor-row-resize hover:bg-border-strong active:bg-border-strong data-[dragging]:bg-primary',
    },
    isDisabled: {
      true: 'cursor-default opacity-50 hover:bg-border active:bg-border',
      /* A finger reaches 10px into each pane, so what sits at a pane's edge stays reachable too. */
      false: ['touch-none select-none [--coarse-hit-gap:20px]', CoarseHitArea.After],
    },
  },
});

/* Compile-time lock: enum values and tv variant keys are the same sets. */
const _assertSeparatorOrientation: AssertExact<
  Orientation,
  NonNullable<VariantProps<typeof resizableSeparatorVariants>['orientation']>
> = true;
void _assertSeparatorOrientation;
