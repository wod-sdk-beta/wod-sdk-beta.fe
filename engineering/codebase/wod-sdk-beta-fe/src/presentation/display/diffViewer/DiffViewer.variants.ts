/** Contains the classes of the diff viewer's parts. */
export const DiffViewerClass = {
  /** The box around the header and the columns. */
  Root: 'overflow-hidden rounded-md border border-border bg-card font-mono text-xs text-card-foreground shadow-sm',
  /** The row of labels and change counts. */
  Header: 'flex items-center justify-between border-b border-border bg-muted/40 px-3 py-1.5 text-xs',
  /** A line-number gutter. */
  Number: 'select-none w-10 shrink-0 border-e border-border px-2 py-0.5 text-end text-muted-foreground tabular-nums',
  /** The text of a line. */
  Text: 'flex-1 whitespace-pre px-2 py-0.5',
  /** The wash of an added line. */
  Added: 'bg-success-soft',
  /** The wash of a removed line. */
  Removed: 'bg-destructive-soft',
} as const;
