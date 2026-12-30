import { FocusRing } from '../../../foundation/styles';

/** Contains the classes of a highlighted comment. */
export const CommentHighlightClass = 'bg-primary-soft/30 ring-1 ring-primary/20 p-2';

/** Contains the classes of the collapse rail's button. */
export const CommentRailButtonClasses = ['flex flex-1 items-stretch -my-1 group/rail rounded-full', FocusRing.Ring];

/** Contains the classes of the rail's line. */
export const CommentRailTrackClass =
  'mx-auto w-px flex-1 bg-border transition-colors group-hover/rail:bg-foreground/30';

/** Contains the classes of the button that opens folded replies. */
export const CommentShowRepliesClasses = [
  'mt-1 inline-flex items-center gap-1 rounded text-xs text-primary-soft-foreground hover:underline active:underline',
  FocusRing.Ring,
];

/** Contains the classes of the button that folds open replies. */
export const CommentCollapseClasses = [
  'mt-1 inline-flex items-center gap-1 rounded text-xs text-muted-foreground hover:text-foreground',
  'active:text-foreground',
  FocusRing.Ring,
];
