import { cn, FocusRing } from '../../../foundation/styles';
import type { MenuItemTone } from '../../nav/menu/Menu.variants';

/** @internal The classes every row of an action sheet shares. */
const RowClass = cn(
  'flex h-12 w-full items-center justify-center bg-card text-base transition-colors hover:bg-muted active:bg-muted',
  FocusRing.Ring,
);

/** Contains the classes of an action row. */
export const ActionSheetActionClass = cn(
  RowClass,
  'px-4 font-medium focus-visible:ring-inset disabled:pointer-events-none disabled:opacity-50',
);

/** Contains the text color of an action row per tone. */
export const ActionSheetToneClass: Record<MenuItemTone, string> = {
  neutral: 'text-foreground',
  danger: 'text-destructive-soft-foreground',
};

/** Contains the classes of the separate row that dismisses the sheet. */
export const ActionSheetCancelClass = cn(RowClass, 'mt-2 rounded-lg font-semibold text-foreground shadow-sm');
