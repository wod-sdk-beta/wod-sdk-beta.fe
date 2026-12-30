import { tv } from '../../../foundation/styles';

/** Contains the classes of a step's tab in the strip. */
export const wizardFormTabVariants = tv({
  base: 'flex items-center gap-2 rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
  variants: {
    isCurrent: { true: 'bg-primary text-primary-foreground' },
    isVisited: { true: '' },
    canJump: { false: 'cursor-default' },
  },
  compoundVariants: [
    { isCurrent: false, isVisited: true, class: 'bg-muted text-foreground hover:bg-muted/70 active:bg-muted/70' },
    { isCurrent: false, isVisited: false, class: 'text-muted-foreground' },
  ],
});
