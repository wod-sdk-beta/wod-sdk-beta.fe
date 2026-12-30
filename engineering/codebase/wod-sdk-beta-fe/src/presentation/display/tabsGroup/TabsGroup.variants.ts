import { CoarseHitArea, FocusRing, tv } from '../../../foundation/styles';

/** Contains the classes of one tab; the axis picks the edge its active underline sits on. */
export const tabVariants = tv({
  base: [
    'inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-muted-foreground',
    'transition-colors pointer-coarse:relative',
    CoarseHitArea.After,
    'hover:text-foreground active:text-foreground',
    FocusRing.Ring,
    'border-transparent data-[state=active]:border-primary data-[state=active]:text-foreground',
    'data-[disabled]:pointer-events-none data-[disabled]:opacity-50',
  ],
  variants: {
    orientation: {
      horizontal: 'border-b-2',
      vertical: 'border-e-2',
    },
  },
});
