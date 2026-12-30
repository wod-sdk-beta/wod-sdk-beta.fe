import { cn, FocusRing, tv } from '../../../foundation/styles';

/** Contains the classes of the area box. */
export const canvasAreaVariants = tv({
  base: [
    'relative h-96 w-full touch-none select-none overflow-hidden rounded-md border border-border bg-muted/30',
    FocusRing.Ring,
  ],
  variants: {
    isPanning: { true: 'cursor-grabbing', false: 'cursor-grab' },
  },
});

/** Contains the classes of the corner group that holds the zoom controls. */
export const CanvasControlGroupClass =
  'absolute bottom-3 end-3 flex cursor-auto items-center gap-0.5 rounded-lg border border-border bg-card p-0.5 shadow-sm';

/** Contains the classes of a zoom control button. */
export const CanvasControlClass = cn(
  'inline-flex h-7 min-w-7 items-center justify-center rounded-md px-1.5 text-xs text-muted-foreground',
  'hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground',
  'disabled:pointer-events-none disabled:opacity-40',
  FocusRing.Ring,
);

/** Contains the classes of the button that shows the percentage. */
export const CanvasResetClass = cn(CanvasControlClass, 'min-w-12 tabular-nums');
