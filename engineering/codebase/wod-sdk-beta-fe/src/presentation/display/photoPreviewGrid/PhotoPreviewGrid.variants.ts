/** Contains the classes of the collage's parts. */
export const PhotoPreviewGridClass = {
  /** The box whose width picks the strip or the grid. */
  Root: '@container min-w-0',
  /** A strip that scrolls below `36rem` of container width, the fitted grid from it on. */
  Mosaic:
    'mx-auto flex max-w-full snap-x snap-proximity gap-2 overflow-x-auto overscroll-x-contain @xl:grid @xl:h-[var(--mosaic-height)] @xl:w-[var(--mosaic-width)] @xl:grid-cols-[var(--mosaic-columns)] @xl:overflow-visible',
  /** A column of the grid, which the strip dissolves. */
  Column: 'contents @xl:flex @xl:min-h-0 @xl:min-w-0 @xl:flex-col @xl:gap-2',
  /** A photo's button. */
  Photo:
    'group relative h-56 w-[var(--photo-width)] shrink-0 snap-start overflow-hidden rounded-xl bg-muted/60 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-white @xl:h-auto @xl:min-h-0 @xl:w-full @xl:flex-[var(--photo-grow)_1_0%]',
  /** The image, drawn whole on the button. */
  Image: 'absolute inset-0 size-full object-contain transition duration-200 group-hover:brightness-90',
  /** The notice of a photo that could not be resolved. */
  Unavailable: 'absolute inset-0 grid place-items-center text-sm text-muted-foreground',
  /** The `+N` wash over the last preview. */
  Overflow:
    'pointer-events-none absolute inset-0 grid place-items-center bg-shade-60 text-2xl font-semibold text-white sm:text-3xl',
} as const;
