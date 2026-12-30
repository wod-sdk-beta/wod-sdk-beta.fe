/** The glass material's utilities, keyed on `data-toast-surface`; the card adds the blur beside them. */
export const ToastGlassClass =
  'data-[toast-surface=glass]:surface-glass-menu ' +
  'data-[toast-surface=glass]:[box-shadow:var(--glass-menu-shadow,0_10px_15px_-3px_rgb(0_0_0/0.1),0_4px_6px_-4px_rgb(0_0_0/0.1)),inset_0_1px_0_var(--glass-highlight,transparent)]';

/** The glass hairline, taken only by the neutral card — a severity's own border keeps its accent. */
export const ToastGlassEdgeClass = 'data-[toast-surface=glass]:border-glass-edge';

/** The icon-only controls: 24px under either pointer, with a 44px hit square centred on each under a coarse one. */
export const ToastIconControlClass =
  'grid size-6 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors ' +
  'hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground ' +
  'focus-visible:outline-hidden focus-visible:ring-1 focus-visible:ring-ring ' +
  'pointer-coarse:relative pointer-coarse:after:absolute pointer-coarse:after:top-1/2 ' +
  'pointer-coarse:after:left-1/2 pointer-coarse:after:size-11 pointer-coarse:after:-translate-1/2';
