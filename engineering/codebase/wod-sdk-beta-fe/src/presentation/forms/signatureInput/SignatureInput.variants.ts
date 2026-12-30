import { tv } from '../../../foundation/styles';

/** Contains the classes of the signature pad's frame, canvas, hint and saved image. */
export const signatureInputVariants = tv({
  slots: {
    pad: 'relative h-40 w-full overflow-hidden rounded-md border border-input bg-field text-foreground',
    canvas: 'absolute inset-0 size-full cursor-crosshair touch-none',
    placeholder:
      'pointer-events-none absolute inset-x-4 bottom-6 border-b border-dashed border-border pb-1 text-xs text-subtle-foreground',
    saved: 'pointer-events-none absolute inset-0 size-full object-contain',
  },
  variants: {
    isInvalid: {
      true: { pad: 'border-destructive-soft-foreground' },
    },
    isReadOnly: {
      true: { pad: 'bg-muted', canvas: 'cursor-default' },
    },
    /* After `isReadOnly`: a disabled pad keeps its own cursor. */
    isDisabled: {
      true: { pad: 'opacity-60', canvas: 'cursor-not-allowed' },
    },
  },
});
