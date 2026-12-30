import { FocusRing, cn } from '../../../foundation/styles';

/** Contains the classes of the floating button, pinned above the page. */
export const BackToTopButtonClass = {
  /** The pill, whatever it shows. */
  Root: cn(
    'fixed z-banner inline-flex items-center justify-center gap-2 rounded-full bg-card text-card-foreground',
    'shadow-lg ring-1 ring-border transition-all hover:shadow-xl active:shadow-xl',
    FocusRing.Ring,
  ),
  /** The box with a visible label. */
  Labelled: 'h-11 px-4 text-sm font-medium',
  /** The round box of the arrow alone. */
  IconOnly: 'h-11 w-11',
} as const;
