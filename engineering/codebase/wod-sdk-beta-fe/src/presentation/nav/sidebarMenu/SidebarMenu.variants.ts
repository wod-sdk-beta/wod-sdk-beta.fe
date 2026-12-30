import { CoarseHitArea, FocusRing } from '../../../foundation/styles';

/** The timing every part of the menu shares, so labels, headings and dividers move as one with the rail. */
export const SidebarMenuMotionClass = 'motion-safe:duration-(--duration-base) motion-safe:ease-(--ease-out)';

/** The classes of a part that fades with the rail. */
export const SidebarMenuFadeClass = `motion-safe:transition-opacity ${SidebarMenuMotionClass}`;

/** The box of a row's leading icon. */
export const SidebarMenuIconClass = 'inline-flex size-5 shrink-0 items-center justify-center text-muted-foreground';

/** The glyph size of an `icon` prop (px). */
export const SidebarMenuIconSize = 16;

/** The classes of a destination row and a group's toggle; neither clips its overflow, which holds the hit area. */
export const SidebarMenuRowClass = [
  'relative flex h-9 w-full min-w-0 items-center gap-2.5 rounded-md px-2.5 text-sm font-medium text-foreground',
  'transition-colors hover:bg-muted active:bg-muted',
  FocusRing.Ring,
  'pointer-coarse:[[data-sidebar-drawer]_&]:h-11',
  CoarseHitArea.AfterX,
];
