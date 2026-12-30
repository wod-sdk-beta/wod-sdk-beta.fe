import { cn } from '../../../foundation/styles';

/** Contains the classes of the black stage, which fills the window without the dialog's own motion. */
export const LightboxStageClass = cn(
  'fixed inset-0 h-dvh max-h-dvh max-w-none gap-1 overflow-hidden bg-black text-white',
  'px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))]',
  'motion-safe:group-data-[state=open]:animate-none motion-safe:group-data-[state=closed]:animate-none',
);

/** Contains the classes of the previous and next buttons. */
export const LightboxStepClass = cn(
  'absolute top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-shade-50 text-white',
  'transition-colors hover:bg-shade-70 active:bg-shade-70',
  'focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-white',
  'disabled:pointer-events-none disabled:opacity-30',
);

/** Contains the classes of one preview in the strip; the shown image's has a white border. */
export const LightboxPreviewClass = cn(
  'size-14 shrink-0 overflow-hidden rounded-lg border-2 border-transparent bg-frost-10 p-0.5 opacity-70 sm:size-16',
  'hover:opacity-100 active:opacity-100 aria-[current=true]:border-white aria-[current=true]:opacity-100',
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
);
