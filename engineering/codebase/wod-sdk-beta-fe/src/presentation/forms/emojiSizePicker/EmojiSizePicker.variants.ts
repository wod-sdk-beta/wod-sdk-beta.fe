import { Size, type ControlSize } from '../../../foundation/styles';

/** Defines how the picker offers one emoji size. */
interface CenterEmojiSizeDisplay {
  /** The English name, which an `EmojiSizePicker.{size}` message replaces. */
  readonly label: string;

  /** The share of the host's width the emoji takes. */
  readonly ratio: number;

  /** The preview's font size, in pixels. */
  readonly glyph: number;
}

/** Contains the emoji sizes. */
export const CenterEmojiSizeDisplays: Readonly<Record<ControlSize, CenterEmojiSizeDisplay>> = {
  [Size.Sm]: { label: 'Small', ratio: 0.18, glyph: 16 },
  [Size.Md]: { label: 'Medium', ratio: 0.25, glyph: 22 },
  [Size.Lg]: { label: 'Large', ratio: 0.32, glyph: 24 },
};

/** The share of the host's width an emoji takes while none is picked. */
export const DefaultEmojiSize = CenterEmojiSizeDisplays[Size.Md].ratio;

/** The greatest font size of a preview, in pixels, so none is clipped by its tile. */
export const DefaultMaxPreviewGlyph = 24;
