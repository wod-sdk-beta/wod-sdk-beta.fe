import type { Breakpoint } from '../../../foundation/device';
import type { Padding } from '../../../foundation/styles';
import { containerVariants } from '../containerLayout/ContainerLayout.variants';
import type { AppShellHeaderHeight } from './AppShellHeader.vue';

/** Contains the header bar's classes per height. */
export const HeaderHeightClass: Record<AppShellHeaderHeight, string> = {
  sm: 'h-12',
  md: 'h-14',
  lg: 'h-16',
  auto: 'min-h-14 flex-wrap py-2',
};

/** Contains the length each fixed header height draws, as `HeaderHeightClass` sets it. */
export const HeaderHeightLength = {
  sm: '3rem',
  md: '3.5rem',
  lg: '4rem',
} as const satisfies Partial<Record<AppShellHeaderHeight, string>>;

/** Contains the classes that pin a rail under the header while the page scrolls; the header reports its height. */
export const PinnedRailClass =
  'sticky top-(--shell-header-height,3.5rem) h-[calc(100svh-var(--shell-header-height,3.5rem))]';

/** Contains the classes that show the sidebar from a breakpoint up, each written out for Tailwind. */
export const SidebarShownClass: Record<Breakpoint, string> = {
  sm: 'hidden sm:flex',
  md: 'hidden md:flex',
  lg: 'hidden lg:flex',
  xl: 'hidden xl:flex',
  '2xl': 'hidden 2xl:flex',
};

/** Defines the padding steps around `AppShellContent`. */
export type AppShellGutter = Extract<
  Padding,
  typeof Padding.None | typeof Padding.Sm | typeof Padding.Md | typeof Padding.Lg
>;

/** Contains the content's padding per step; `lg` grows from 12px with the window. */
export const GutterClass: Record<AppShellGutter, string> = {
  none: 'p-0',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-3 sm:p-6 xl:p-8',
};

/** Contains the max-width class per container step, shared with `ContainerLayout`. */
export const ContentWidthClass = containerVariants.variants.size;
