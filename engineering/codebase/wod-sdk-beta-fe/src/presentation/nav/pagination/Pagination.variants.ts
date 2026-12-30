import { CoarseHitArea, cn, FocusRing } from '../../../foundation/styles';

/** The classes of every button in the row: 32px drawn, with a 44px hit area centred on it under a finger. */
const ButtonClass = cn(
  'relative inline-flex h-8 min-w-8 items-center justify-center rounded-md border border-transparent px-2 text-sm transition-colors disabled:pointer-events-none disabled:opacity-50',
  FocusRing.Ring,
  CoarseHitArea.After,
);

/** The classes of a button that leads to another page. */
export const PageButtonClass = cn(ButtonClass, 'hover:bg-muted active:bg-muted');

/** The classes of the current page's button. */
export const CurrentPageButtonClass = cn(ButtonClass, 'border-primary bg-primary text-primary-foreground');

/** The class of an arrow, which points the way the pages run. */
export const ArrowClass = 'rtl:-scale-x-100';
