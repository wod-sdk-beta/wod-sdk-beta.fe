import type { ControlSize } from '../../../foundation/styles';
import { HeadingSize } from '../heading/Heading.variants';

/** Contains the heading size of the value per tile size. */
export const StatCardValueSize: Record<
  ControlSize,
  Extract<HeadingSize, typeof HeadingSize.Xxl | typeof HeadingSize.Xxxl | typeof HeadingSize.Xxxxl>
> = {
  sm: HeadingSize.Xxl,
  md: HeadingSize.Xxxl,
  lg: HeadingSize.Xxxxl,
};

/** Contains the classes of a tile that is a link or a button. */
export const StatCardInteractiveClass =
  'relative rounded-lg transition-colors hover:bg-muted/50 active:bg-muted/50 has-[:focus-visible]:ring-2 ' +
  'has-[:focus-visible]:ring-ring';

/** Contains the classes of the label control, stretched over the tile. */
export const StatCardControlClass =
  'text-start after:absolute after:inset-0 after:rounded-lg after:content-[""] focus-visible:outline-hidden';
