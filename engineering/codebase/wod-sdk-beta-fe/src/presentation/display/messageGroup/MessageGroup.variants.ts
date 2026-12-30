import { FocusRing } from '../../../foundation/styles';

/** Contains the classes of the scrolling viewport; its ring sits inside, since the box around it may clip. */
export const MessageGroupScrollerClasses = [
  'flex-1 min-h-0 overflow-y-auto px-3 py-3 focus-visible:ring-inset',
  FocusRing.Ring,
];

/** Contains the classes of the floating jump-to-latest button. */
export const MessageGroupJumpClasses = [
  'absolute bottom-3 end-3 inline-flex h-9 w-9 items-center justify-center rounded-full border border-border',
  'bg-background text-foreground shadow-md hover:bg-muted active:bg-muted',
  FocusRing.Ring,
];
