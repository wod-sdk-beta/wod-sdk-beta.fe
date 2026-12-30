import { cn, PopMotion } from '../../../foundation/styles';
import type { OverlaySize } from '../OverlaySize';
import type { ModalPhoneLayout } from './ModalPhoneLayout';

/** Contains the panel's own classes: it caps at the window, and scrolls whole where it has no body to scroll. */
export const ModalPanelClass =
  'ui-modal-content relative flex max-h-[calc(100dvh-2rem)] w-full flex-col overflow-y-auto overscroll-contain outline-hidden';

/** Contains the card's width per size step. */
export const ModalSizeClass: Record<OverlaySize, string> = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  full: 'max-w-none',
};

/** Contains the held height paired with each width step, capped at the window. */
export const ModalFixedHeightClass: Record<OverlaySize, string> = {
  sm: 'h-[min(24rem,calc(100dvh-2rem))]',
  md: 'h-[min(32rem,calc(100dvh-2rem))]',
  lg: 'h-[min(40rem,calc(100dvh-2rem))]',
  xl: 'h-[min(48rem,calc(100dvh-2rem))]',
  full: 'h-[calc(100dvh-2rem)]',
};

/** Contains the classes of the full-window layer that holds the panel. */
export const ModalLayerClass = cn(
  'ui-modal-layer group fixed inset-0 z-modal grid place-items-center overflow-y-auto p-4',
  'motion-safe:data-[state=open]:animate-(--animate-fade-in)',
  'motion-safe:data-[state=closed]:animate-(--animate-fade-out)',
  // A closing dialog takes no press, so a double click runs its action once.
  'data-[state=closed]:pointer-events-none',
);

/** Contains the layer's classes per phone layout. */
export const ModalLayerPhoneClass: Record<ModalPhoneLayout, string> = {
  fullscreen: 'max-sm:place-items-stretch max-sm:p-0',
  sheet: 'max-sm:items-end max-sm:justify-items-stretch max-sm:p-0',
  card: '',
};

/** Contains the classes of the frame that centres the panel. */
export const ModalFrameClass = 'ui-modal-frame grid w-full justify-items-center';

/** Contains the frame's classes per phone layout. */
export const ModalFramePhoneClass: Record<ModalPhoneLayout, string> = {
  fullscreen: 'max-sm:justify-items-stretch',
  sheet: 'max-sm:justify-items-stretch',
  card: '',
};

/** Contains the panel's classes per phone layout; a `<form>` right inside a fullscreen panel joins its column. */
export const ModalPanelPhoneClass: Record<ModalPhoneLayout, string> = {
  fullscreen: cn(
    'max-sm:h-dvh max-sm:max-h-dvh max-sm:w-full max-sm:max-w-none max-sm:rounded-none',
    'max-sm:[--ui-overlay-inset-top:env(safe-area-inset-top)]',
    'max-sm:[&>form]:flex max-sm:[&>form]:min-h-0 max-sm:[&>form]:flex-1 max-sm:[&>form]:flex-col',
  ),
  sheet: 'max-sm:w-full max-sm:max-w-none max-sm:rounded-t-2xl max-sm:rounded-b-none',
  card: '',
};

/** @internal The motion of a panel that rises from the bottom edge of a phone and pops as a card. */
const RisingMotion = cn(
  'sm:motion-safe:group-data-[state=open]:animate-(--animate-pop-in)',
  'sm:motion-safe:group-data-[state=closed]:animate-(--animate-pop-out)',
  'max-sm:motion-safe:group-data-[state=open]:animate-(--animate-sheet-in)',
  'max-sm:motion-safe:group-data-[state=closed]:animate-(--animate-sheet-out)',
);

/** Contains the panel's enter and exit per phone layout. */
export const ModalMotionClass: Record<ModalPhoneLayout, string> = {
  fullscreen: RisingMotion,
  sheet: RisingMotion,
  card: PopMotion.Group,
};
