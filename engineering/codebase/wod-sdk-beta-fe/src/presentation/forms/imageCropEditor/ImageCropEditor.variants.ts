import { tv } from '../../../foundation/styles';

/** Contains the classes of the crop editor's frame, surround, box, guides and handles. */
export const imageCropEditorVariants = tv({
  slots: {
    root: 'relative block w-full select-none',
    image: 'block rounded-md',
    surround: 'pointer-events-none absolute overflow-hidden rounded-md',
    shade: 'absolute shadow-[0_0_0_9999px_color-mix(in_srgb,var(--shade-color,#000)_50%,transparent)]',
    box: 'absolute outline-2 outline-white focus-visible:outline-primary',
    guide: 'pointer-events-none absolute border-frost-60',
    handle: 'absolute size-3 rounded-sm border border-primary bg-white',
  },
  variants: {
    isDisabled: {
      true: { root: 'opacity-60' },
    },
    isLocked: {
      true: { box: 'cursor-default' },
      false: { box: 'cursor-move touch-none' },
    },
    /* Physical sides; the dragging box takes its handle's cursor, so this follows `isLocked` to replace its one. */
    position: {
      nw: { handle: '-left-1.5 -top-1.5 cursor-nwse-resize', box: 'cursor-nwse-resize' },
      ne: { handle: '-right-1.5 -top-1.5 cursor-nesw-resize', box: 'cursor-nesw-resize' },
      sw: { handle: '-left-1.5 -bottom-1.5 cursor-nesw-resize', box: 'cursor-nesw-resize' },
      se: { handle: '-right-1.5 -bottom-1.5 cursor-nwse-resize', box: 'cursor-nwse-resize' },
      n: { handle: 'left-1/2 -top-1.5 -translate-x-1/2 cursor-ns-resize', box: 'cursor-ns-resize' },
      s: { handle: 'left-1/2 -bottom-1.5 -translate-x-1/2 cursor-ns-resize', box: 'cursor-ns-resize' },
      e: { handle: '-right-1.5 top-1/2 -translate-y-1/2 cursor-ew-resize', box: 'cursor-ew-resize' },
      w: { handle: '-left-1.5 top-1/2 -translate-y-1/2 cursor-ew-resize', box: 'cursor-ew-resize' },
    },
  },
});
