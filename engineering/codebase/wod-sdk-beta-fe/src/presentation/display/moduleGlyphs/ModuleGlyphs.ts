/** Contains the x (or y) of the three cells on the 24-unit canvas. */
export const CellPositions: ReadonlyArray<number> = [3, 9.5, 16];

/** Contains the width and height of one cell (canvas units). */
export const CellSize = 5;

/** Contains the corner radius of a bar (canvas units). */
export const BarCornerRx = 2.4;

/** Defines props for a fixed-geometry glyph. */
export interface GlyphProps {
  /** The glyph's pixel size. */
  readonly size?: number;
}
