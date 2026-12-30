import { Size, type ControlSize } from '../../../foundation/styles';

/** Contains the root's spacing per size. */
export const EmptyStateWrapClass: Readonly<Record<ControlSize, string>> = {
  [Size.Sm]: 'gap-2 py-6',
  [Size.Md]: 'gap-3 py-10',
  [Size.Lg]: 'gap-4 py-16',
};

/** Contains the classes of the icon's disc, before its size. */
export const EmptyStateDiscClass = 'flex items-center justify-center rounded-full bg-muted text-muted-foreground';

/** Contains the disc's size per size. */
export const EmptyStateDiscSizeClass: Readonly<Record<ControlSize, string>> = {
  [Size.Sm]: 'h-10 w-10',
  [Size.Md]: 'h-14 w-14',
  [Size.Lg]: 'h-20 w-20',
};

/** Contains the pixel size of the `icon` prop's glyph per size (px). */
export const EmptyStateIconSize: Readonly<Record<ControlSize, number>> = {
  [Size.Sm]: 20,
  [Size.Md]: 24,
  [Size.Lg]: 32,
};
