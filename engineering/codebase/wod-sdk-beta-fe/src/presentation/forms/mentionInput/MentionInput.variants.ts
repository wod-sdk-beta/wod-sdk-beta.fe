import { tv } from '../../../foundation/styles';

/** Contains the classes of the suggestion list. */
export const MentionListClass =
  'max-h-64 min-w-48 max-w-72 overflow-y-auto rounded-md border border-border-strong/60 bg-popover p-1 text-popover-foreground shadow-lg';

/** Styles one suggestion. */
export const mentionOptionVariants = tv({
  base: 'flex cursor-default flex-col rounded-sm px-2 py-1.5 text-sm',
  variants: { isHighlighted: { true: 'bg-primary-soft text-primary-soft-foreground' } },
});
