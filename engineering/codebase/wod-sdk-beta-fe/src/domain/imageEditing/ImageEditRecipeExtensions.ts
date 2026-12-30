import {
  ImageEditFormat,
  ImageEditIssue,
  type ImageEditBounds,
  type ImageEditRecipe,
  type ImageEditRotation,
} from './ImageEditRecipe';

/** The quarter turns a recipe may name. */
const Rotations: ReadonlyArray<ImageEditRotation> = [0, 90, 180, 270];

/** The encoders a recipe may name. */
const Formats: ReadonlyArray<ImageEditFormat> = Object.values(ImageEditFormat);

/** Checks for a positive whole number. */
const isDimension = (value: number) => Number.isSafeInteger(value) && value > 0;

/** Extends an edit recipe with its defaults, copy, output size and validation. */
export const ImageEditRecipeExtensions = {
  /** Returns a recipe that changes nothing and writes PNG. */
  create(): ImageEditRecipe {
    return {
      crop: null,
      rotate: 0,
      flipHorizontal: false,
      flipVertical: false,
      resize: null,
      output: { format: ImageEditFormat.Png, quality: 90 },
      removeBackground: false,
    };
  },
  /** Returns a deep copy. */
  copy(recipe: ImageEditRecipe): ImageEditRecipe {
    return {
      ...recipe,
      crop: recipe.crop ? { ...recipe.crop } : null,
      resize: recipe.resize ? { ...recipe.resize } : null,
      output: { ...recipe.output },
    };
  },
  /** Returns the size after the crop and the rotation. */
  size(recipe: ImageEditRecipe, width: number, height: number): { readonly width: number; readonly height: number } {
    const crop = recipe.crop ?? { width, height };
    return recipe.rotate === 90 || recipe.rotate === 270
      ? { width: crop.height, height: crop.width }
      : { width: crop.width, height: crop.height };
  },
  /** Returns the first thing wrong with a recipe, or `undefined`. */
  validate(recipe: ImageEditRecipe, bounds: ImageEditBounds): ImageEditIssue | undefined {
    const { naturalWidth: width, naturalHeight: height, maxDimension, maxPixels } = bounds;
    if (![width, height, maxDimension, maxPixels].every(isDimension) || width * height > maxPixels)
      return ImageEditIssue.Source;
    const crop = recipe.crop;
    if (
      crop &&
      (!Number.isSafeInteger(crop.x) ||
        !Number.isSafeInteger(crop.y) ||
        crop.x < 0 ||
        crop.y < 0 ||
        !isDimension(crop.width) ||
        !isDimension(crop.height) ||
        crop.x + crop.width > width ||
        crop.y + crop.height > height)
    )
      return ImageEditIssue.Crop;
    if (!Rotations.includes(recipe.rotate)) return ImageEditIssue.Rotation;
    const size = recipe.resize ?? ImageEditRecipeExtensions.size(recipe, width, height);
    if (
      !isDimension(size.width) ||
      !isDimension(size.height) ||
      size.width > maxDimension ||
      size.height > maxDimension ||
      size.width * size.height > maxPixels
    )
      return ImageEditIssue.Resize;
    if (
      !Formats.includes(recipe.output.format) ||
      !Number.isSafeInteger(recipe.output.quality) ||
      recipe.output.quality < 1 ||
      recipe.output.quality > 100
    )
      return ImageEditIssue.Output;
    if (recipe.removeBackground && !bounds.canRemoveBackground) return ImageEditIssue.Background;
    return undefined;
  },
} as const;
