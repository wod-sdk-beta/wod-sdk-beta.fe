import { tv } from '../../../foundation/styles';

/* A literal focus ring: the component's stylesheet scans only its own modules, so `FocusRing.Ring` is not in it. */
/** Contains the surface and handle classes of the point input. */
export const pointInputVariants = tv({
  slots: {
    root: 'relative aspect-square w-full touch-none select-none overflow-hidden rounded-md border border-border bg-cover bg-center focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
    thumb:
      'pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary shadow-md ring-1 ring-shade-20',
  },
  variants: {
    isDisabled: {
      true: { root: 'pointer-events-none opacity-50' },
    },
    isReadOnly: {
      true: {
        root: 'cursor-default bg-muted focus-visible:ring-1 focus-visible:ring-muted-foreground',
        thumb: 'bg-muted-foreground shadow-none',
      },
    },
  },
});
