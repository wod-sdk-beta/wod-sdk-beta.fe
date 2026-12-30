import { FocusRing, cn } from '../../../foundation/styles';

/** @internal The box a toolbar's button and link share. */
const Item = 'inline-flex h-8 items-center justify-center rounded-sm px-2 text-sm';

/** Contains the classes of the toolbar and its parts. */
export const ToolbarClass = {
  /** The bordered strip. */
  Root: 'inline-flex items-center gap-1 rounded-md border border-border bg-background p-1',
  /** The strip laid out as a column. */
  Vertical: 'flex-col items-stretch',
  /** One action button. */
  Button: cn(
    Item,
    'transition-colors hover:bg-muted active:bg-muted',
    FocusRing.Ring,
    'disabled:pointer-events-none disabled:opacity-50',
  ),
  /** One anchor. */
  Link: cn(
    Item,
    'text-foreground underline-offset-2 transition-colors',
    'hover:bg-muted active:bg-muted hover:underline active:underline',
    FocusRing.Ring,
  ),
  /** The hairline between two groups. */
  Separator: 'shrink-0 bg-border',
  /** The hairline across a vertical toolbar. */
  SeparatorAcrossColumn: 'mx-1 h-px',
  /** The hairline across a horizontal toolbar. */
  SeparatorAcrossRow: 'my-1 w-px self-stretch',
} as const;
