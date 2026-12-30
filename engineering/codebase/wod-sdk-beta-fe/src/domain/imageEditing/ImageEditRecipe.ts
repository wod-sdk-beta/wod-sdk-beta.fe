/** Defines a rectangle of the upright original, in its own pixels. */
export interface ImageEditCrop {
  /** The left edge. */
  readonly x: number;
  /** The top edge. */
  readonly y: number;
  /** The width. */
  readonly width: number;
  /** The height. */
  readonly height: number;
}

/** Defines a clockwise rotation in degrees, applied after the crop. */
export type ImageEditRotation = 0 | 90 | 180 | 270;

/** Defines the encoder of the edited image. */
export const ImageEditFormat = {
  /** Refers to PNG. */
  Png: 'png',
  /** Refers to JPEG. */
  Jpeg: 'jpeg',
  /** Refers to WebP. */
  Webp: 'webp',
} as const;

export type ImageEditFormat = (typeof ImageEditFormat)[keyof typeof ImageEditFormat];

/** Defines what to do to an image; it holds no bytes, URL or storage identity. */
export interface ImageEditRecipe {
  /** The crop of the original, or none. */
  readonly crop: ImageEditCrop | null;
  /** The rotation. */
  readonly rotate: ImageEditRotation;
  /** Mirrors left and right. */
  readonly flipHorizontal: boolean;
  /** Mirrors top and bottom. */
  readonly flipVertical: boolean;
  /** The output size, or that of the crop. */
  readonly resize: { readonly width: number; readonly height: number } | null;
  /** The encoder and its quality, 1 to 100. */
  readonly output: { readonly format: ImageEditFormat; readonly quality: number };
  /** Cuts the background out. */
  readonly removeBackground: boolean;
}

/** Defines the caller's limits on a recipe. */
export interface ImageEditBounds {
  /** The width of the original. */
  readonly naturalWidth: number;
  /** The height of the original. */
  readonly naturalHeight: number;
  /** The longest output side allowed. */
  readonly maxDimension: number;
  /** The most pixels allowed. */
  readonly maxPixels: number;
  /** Whether background removal is offered. */
  readonly canRemoveBackground: boolean;
}

/** Defines what is wrong with a recipe; presentation owns the wording. */
export const ImageEditIssue = {
  /** Refers to an original outside the limits. */
  Source: 'source',
  /** Refers to a crop outside the original. */
  Crop: 'crop',
  /** Refers to a rotation that is no quarter turn. */
  Rotation: 'rotation',
  /** Refers to an output size outside the limits. */
  Resize: 'resize',
  /** Refers to an unknown format or a quality outside 1 to 100. */
  Output: 'output',
  /** Refers to background removal that is not offered. */
  Background: 'background',
} as const;

export type ImageEditIssue = (typeof ImageEditIssue)[keyof typeof ImageEditIssue];
