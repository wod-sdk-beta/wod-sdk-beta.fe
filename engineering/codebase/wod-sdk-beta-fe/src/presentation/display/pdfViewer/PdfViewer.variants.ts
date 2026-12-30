/** Contains the classes of the PDF viewer's parts. */
export const PdfViewerClass = {
  /** The box around the toolbar and the document. */
  Root: 'flex flex-col overflow-hidden rounded-md border border-border bg-card text-card-foreground shadow-sm',
  /** The row of page and zoom controls. */
  Toolbar: 'flex items-center gap-1 border-b border-border bg-muted/40 px-2 py-1.5',
  /** An icon button or link of the toolbar. */
  Button:
    'inline-flex h-7 w-7 items-center justify-center rounded text-muted-foreground hover:bg-muted active:bg-muted hover:text-foreground active:text-foreground disabled:opacity-40',
  /** The document area. */
  Frame: 'w-full bg-muted',
} as const;
