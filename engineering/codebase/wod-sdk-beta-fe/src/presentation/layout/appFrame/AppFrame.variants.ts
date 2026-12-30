import { NavbarVariant } from '../navbar/Navbar.variants';

/** Defines the surface an `AppFrame` paints its chrome with: a bar's opaque or glass one, never none. */
export type AppFrameVariant = Extract<NavbarVariant, typeof NavbarVariant.Solid | typeof NavbarVariant.Glass>;

/** Contains the colour of the frame's hairlines per variant. */
export const EdgeClass: Record<AppFrameVariant, string> = {
  solid: 'border-border',
  glass: 'border-glass-edge',
};

/** The timing the sidebar, the brand cell and the version share, so they fold as one. */
const MotionClass = 'motion-safe:duration-(--duration-base) motion-safe:ease-(--ease-out)';

/** The classes that animate the sidebar's width. */
export const SidebarMotionClass = `motion-safe:transition-[--frame-sidebar-size] ${MotionClass}`;

/** The classes that animate the version as it folds with the rail. */
export const VersionMotionClass = `motion-safe:transition-[grid-template-columns,opacity] ${MotionClass}`;

/** The bar's box: the token's height, hairline included, plus the device's top inset; its row fills what is left. */
export const BarClass =
  'h-[calc(var(--frame-bar-height)+env(safe-area-inset-top,0px))] gap-0 px-0 pt-[env(safe-area-inset-top,0px)] print:hidden';

/** The classes of a bar that can hide: `relative` replaces `sticky`, which would pin a hidden bar on screen. */
export const HideableBarClass = 'relative transition-[margin-top] duration-200 ease-out motion-reduce:transition-none';

/** The class of a hidden bar: its negative margin collapses the bar's grid row, so the page grows into its space. */
export const HiddenBarClass = '-mt-[calc(var(--frame-bar-height)+env(safe-area-inset-top,0px))]';

/** The 44px hit area of the app's own brand link under a finger, centred on it, so the link keeps its size. */
export const BrandLinkClass =
  'pointer-coarse:[&_a]:relative pointer-coarse:[&_a]:after:absolute pointer-coarse:[&_a]:after:top-1/2 ' +
  'pointer-coarse:[&_a]:after:left-1/2 pointer-coarse:[&_a]:after:size-full pointer-coarse:[&_a]:after:min-h-11 ' +
  'pointer-coarse:[&_a]:after:min-w-11 pointer-coarse:[&_a]:after:-translate-1/2';

/** The classes of the brand cell above the sidebar, as wide as it. */
export const BrandCellClass = 'flex w-(--frame-sidebar-size) shrink-0 items-center overflow-hidden border-e';

/** The brand cell's padding over the rail: the brand is centred, and the end padding holds it still as it narrows. */
export const RailBrandCellClass = 'justify-center ps-px pe-[calc(var(--frame-sidebar-size)-var(--frame-rail-width))]';

/** The brand cell's padding over the open sidebar: a brand-size mark starts where the rail centres it. */
export const OpenBrandCellClass = 'ps-[calc((var(--frame-rail-width)-var(--frame-brand-size))/2)] pe-1.5';

/** The classes of the main region while a page owns its scrolling: no scroll, gutter or end padding of its own. */
export const LockedMainClass = 'overflow-hidden pb-0 [scrollbar-gutter:auto]';

/** The classes that give a page owning its scrolling the height main leaves; its end padding moves to the page. */
export const LockedColumnClass = 'flex min-h-0 flex-col pb-0 sm:pb-0 xl:pb-0 *:flex *:min-h-0 *:flex-1 *:flex-col';

/** The page column's end padding, the `lg` gutter's bottom side. */
export const LockedEndClass = 'pb-3 sm:pb-6 xl:pb-8';
