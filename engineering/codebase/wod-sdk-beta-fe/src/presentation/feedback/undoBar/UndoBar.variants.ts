import { OverlayPosition } from '../../../foundation/styles';

/** Contains the corner or centered edge each position pins the bar to. */
export const UndoBarPositionClass: Readonly<Record<OverlayPosition, string>> = {
  [OverlayPosition.TopRight]: 'top-4 right-4',
  [OverlayPosition.TopLeft]: 'top-4 left-4',
  [OverlayPosition.TopCenter]: 'top-4 left-1/2 -translate-x-1/2',
  [OverlayPosition.BottomRight]: 'bottom-4 right-4',
  [OverlayPosition.BottomLeft]: 'bottom-4 left-4',
  [OverlayPosition.BottomCenter]: 'bottom-4 left-1/2 -translate-x-1/2',
};

/** The panel's padding and slide motion, keyed on the `data-state` its `Presence` sets. */
export const UndoBarPanelClass =
  'px-4 py-2.5 motion-safe:data-[state=open]:animate-(--animate-slide-in-bottom) ' +
  'motion-safe:data-[state=closed]:animate-(--animate-slide-out-bottom) motion-reduce:animate-none';
