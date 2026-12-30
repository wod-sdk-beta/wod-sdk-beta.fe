import { NumberExtensions } from '../../../foundation/numbers/NumberExtensions';

/** Defines a crop in the image's natural pixels. */
export interface CropRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Defines an image's natural size. */
export interface CropImage {
  readonly width: number;
  readonly height: number;
}

/** Defines a position in the image's natural pixels. */
export interface CropPoint {
  readonly x: number;
  readonly y: number;
}

/** Defines what a resize keeps to. */
export interface CropLimits {
  readonly image: CropImage;

  /** The smallest side. */
  readonly minSide: number;

  /** The locked width-to-height ratio; absent resizes freely. */
  readonly ratio?: number;
}

/** Defines what a drag holds: the whole box, a corner or an edge. */
export const CropHandle = {
  Move: 'move',
  North: 'n',
  South: 's',
  East: 'e',
  West: 'w',
  NorthEast: 'ne',
  NorthWest: 'nw',
  SouthEast: 'se',
  SouthWest: 'sw',
} as const;

export type CropHandle = (typeof CropHandle)[keyof typeof CropHandle];

/** Defines the handles that resize the box. */
export type ResizeHandle = Exclude<CropHandle, typeof CropHandle.Move>;

/* The lower bound wins when the two cross: a crop wider than its room starts at the image's edge. */
const within = (value: number, min: number, max: number): number =>
  NumberExtensions.clamp(value, min, Math.max(min, max));

/** Extends crop rectangles with the geometry of dragging them. */
export const CropExtensions = {
  /** The largest centred crop at a ratio, or the middle 80% of the image without one. */
  initial({ width, height }: CropImage, ratio?: number): CropRect {
    if (ratio === undefined) return { x: width * 0.1, y: height * 0.1, width: width * 0.8, height: height * 0.8 };
    const fitWidth = Math.min(width, height * ratio);
    const fitHeight = fitWidth / ratio;
    return { x: (width - fitWidth) / 2, y: (height - fitHeight) / 2, width: fitWidth, height: fitHeight };
  },

  /** Moves a crop by an offset, kept inside the image. */
  moved(rect: CropRect, dx: number, dy: number, image: CropImage): CropRect {
    return {
      ...rect,
      x: within(rect.x + dx, 0, image.width - rect.width),
      y: within(rect.y + dy, 0, image.height - rect.height),
    };
  },

  /** Fits a crop into the image: cut to its size, then moved inside. */
  fitted(rect: CropRect, image: CropImage): CropRect {
    const width = Math.min(rect.width, image.width);
    const height = Math.min(rect.height, image.height);
    return CropExtensions.moved({ ...rect, width, height }, 0, 0, image);
  },

  /** @internal The corner a handle holds; an edge handle holds an end of its edge. */
  gripOf(rect: CropRect, handle: ResizeHandle): CropPoint {
    return {
      x: handle.includes(CropHandle.West) ? rect.x : rect.x + rect.width,
      y: handle.includes(CropHandle.North) ? rect.y : rect.y + rect.height,
    };
  },

  /** Resizes a crop by dragging one handle to a point; the opposite side stays anchored. */
  resized(rect: CropRect, handle: ResizeHandle, point: CropPoint, { image, minSide, ratio }: CropLimits): CropRect {
    const east = handle.includes(CropHandle.East);
    const west = handle.includes(CropHandle.West);
    const south = handle.includes(CropHandle.South);
    const north = handle.includes(CropHandle.North);
    const anchorX = west ? rect.x + rect.width : rect.x;
    const anchorY = north ? rect.y + rect.height : rect.y;
    const roomX = west ? anchorX : image.width - anchorX;
    const roomY = north ? anchorY : image.height - anchorY;
    let width = east || west ? within(west ? anchorX - point.x : point.x - anchorX, minSide, roomX) : rect.width;
    let height = north || south ? within(north ? anchorY - point.y : point.y - anchorY, minSide, roomY) : rect.height;
    if (ratio !== undefined) {
      height = width / ratio;
      if (height > roomY) {
        height = roomY;
        width = height * ratio;
      }
      if (height < minSide) {
        height = Math.min(minSide, roomY);
        width = Math.min(height * ratio, roomX);
      }
    }
    return {
      x: west ? anchorX - width : east ? anchorX : rect.x,
      y: north ? anchorY - height : south ? anchorY : rect.y,
      width,
      height,
    };
  },

  /** Drags a crop by an offset: the box moves, a handle travels with the pointer. No offset changes nothing. */
  dragged(rect: CropRect, handle: CropHandle, dx: number, dy: number, limits: CropLimits): CropRect {
    if (dx === 0 && dy === 0) return rect;
    if (handle === CropHandle.Move) return CropExtensions.moved(rect, dx, dy, limits.image);
    const grip = CropExtensions.gripOf(rect, handle);
    return CropExtensions.resized(rect, handle, { x: grip.x + dx, y: grip.y + dy }, limits);
  },

  /** Rounds a crop to whole pixels by its edges, so one that ends at the image's edge still does. */
  rounded(rect: CropRect): CropRect {
    const x = Math.round(rect.x);
    const y = Math.round(rect.y);
    return {
      x,
      y,
      width: Math.max(1, Math.round(rect.x + rect.width) - x),
      height: Math.max(1, Math.round(rect.y + rect.height) - y),
    };
  },

  /** Checks whether two crops cover the same pixels. */
  isSame(left: CropRect, right: CropRect): boolean {
    return left.x === right.x && left.y === right.y && left.width === right.width && left.height === right.height;
  },
} as const;
