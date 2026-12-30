import { Align, cn } from '../../../foundation/styles';
import type { OverlaySize } from '../OverlaySize';
import type { DrawerSide } from './DrawerSide';
import type { DrawerSnap } from './DrawerSnap';

/** @internal The slide of a panel from its edge, timed by its `data-state`. */
const SlideMotion =
  'motion-safe:transition-transform motion-safe:duration-(--duration-base) motion-safe:ease-(--ease-out)';

/** Contains the panel's classes per edge: its place, its border and where it slides to when closed. */
export const DrawerSideClass: Record<DrawerSide, string> = {
  start: cn(
    'inset-y-0 start-0 h-full w-full border-e',
    'data-[state=closed]:-translate-x-full rtl:data-[state=closed]:translate-x-full',
    SlideMotion,
  ),
  end: cn(
    'inset-y-0 end-0 h-full w-full border-s',
    'data-[state=closed]:translate-x-full rtl:data-[state=closed]:-translate-x-full',
    SlideMotion,
  ),
  top: cn('inset-x-0 top-0 w-full border-b data-[state=closed]:-translate-y-full', SlideMotion),
  bottom: cn('inset-x-0 bottom-0 w-full border-t data-[state=closed]:translate-y-full', SlideMotion),
};

/** @internal The width per size step of a panel on a side edge. */
const HorizontalSizeClass: Record<OverlaySize, string> = {
  sm: 'sm:max-w-sm',
  md: 'sm:max-w-md',
  lg: 'sm:max-w-lg',
  xl: 'sm:max-w-2xl',
  full: '',
};

/** @internal The height per size step of a panel on the top or bottom edge. */
const VerticalSizeClass: Record<OverlaySize, string> = {
  sm: 'max-h-[40vh]',
  md: 'max-h-[60vh]',
  lg: 'max-h-[75vh]',
  xl: 'max-h-[85vh]',
  full: 'max-h-dvh',
};

/** Returns the class of a size step across the panel's edge. */
export function drawerSizeClass(side: DrawerSide, size: OverlaySize): string {
  return side === Align.Start || side === Align.End ? HorizontalSizeClass[size] : VerticalSizeClass[size];
}

/** Contains the height of a sheet per rest. */
export const DrawerSnapClass: Record<DrawerSnap, string> = {
  peek: 'h-[25dvh]',
  half: 'h-[50dvh]',
  tall: 'h-[75dvh]',
  full: 'h-[calc(100dvh-3rem)]',
  content: 'h-auto max-h-[calc(100dvh-3rem)]',
};

/** Contains the classes of a panel with a handle, which slides out from wherever a drag left it. */
export const DrawerHandledClass =
  'gap-0 rounded-t-xl pt-0 translate-y-(--ui-sheet-offset) motion-safe:transition-[height,translate,transform]';

/** Contains the backdrop's fade, as long as the panel's slide. */
export const DrawerBackdropClass =
  'motion-safe:transition-opacity motion-safe:duration-(--duration-base) motion-safe:ease-(--ease-out) data-[state=closed]:opacity-0';
