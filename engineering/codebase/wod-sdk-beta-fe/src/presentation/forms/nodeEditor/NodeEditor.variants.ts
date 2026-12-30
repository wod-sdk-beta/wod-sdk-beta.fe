/** Contains the editor's frame. */
export const NodeEditorClass =
  'relative h-96 w-full overflow-hidden rounded-md border border-border bg-muted/30 touch-none select-none';

/** Contains the row of controls that move the chosen node. */
export const MoveControlsClass = 'absolute start-3 top-3 flex flex-wrap items-center gap-1 rounded border bg-card p-2';

/** Contains the locked look of one of those controls. */
export const MoveControlClass = 'disabled:cursor-not-allowed disabled:opacity-50';

/** Contains the column of view controls. */
export const ViewControlsClass =
  'absolute bottom-3 end-3 flex flex-col gap-1 rounded-md border border-border bg-card p-1 shadow-sm';

/** Contains one view control. */
export const ViewControlClass =
  'inline-flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground';

/** Contains the default node box. */
export const NodeBoxClass =
  'flex h-full w-full items-center justify-center rounded-md border border-border bg-card px-3 text-sm font-medium shadow-sm';
