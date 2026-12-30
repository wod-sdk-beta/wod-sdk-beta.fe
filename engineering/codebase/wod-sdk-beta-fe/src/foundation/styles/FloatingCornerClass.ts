import { FloatingCorner } from './enums/FloatingCorner';

/**
 * The classes pinning a `fixed` element to each corner, written in full for Tailwind to read.
 * @remarks Logical offsets follow the writing direction; a centred value centres in both.
 */
export const FloatingCornerClass: Readonly<Record<FloatingCorner, string>> = {
  [FloatingCorner.BottomEnd]: 'bottom-6 end-6',
  [FloatingCorner.BottomStart]: 'bottom-6 start-6',
  [FloatingCorner.BottomCenter]: 'bottom-6 left-1/2 -translate-x-1/2',
  [FloatingCorner.TopEnd]: 'top-6 end-6',
  [FloatingCorner.TopStart]: 'top-6 start-6',
  [FloatingCorner.TopCenter]: 'top-6 left-1/2 -translate-x-1/2',
};
