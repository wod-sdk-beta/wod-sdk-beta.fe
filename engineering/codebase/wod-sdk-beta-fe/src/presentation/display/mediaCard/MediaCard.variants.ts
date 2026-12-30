import { SurfaceBlur } from '../../../foundation/styles';

/* The card draws the focus ring while its link is focused; the mechanics are in MediaCard.spec.md. */

/** Contains the classes of the card. */
export const MediaCardRootClass =
  'group/media-card relative isolate flex min-w-0 flex-col justify-end overflow-hidden rounded-2xl border ' +
  'border-border bg-muted transition-colors has-[[data-card-link]]:hover:border-primary/40 ' +
  'has-[[data-card-link]]:active:border-primary/40 has-[[data-card-link]:focus-visible]:outline-2 ' +
  'has-[[data-card-link]:focus-visible]:outline-offset-2 has-[[data-card-link]:focus-visible]:outline-ring';

/* Zoom and grayscale act on the images: a filter on this layer would trap a carousel's arrows under the link. */

/** Contains the classes of the media layer. */
export const MediaCardMediaClass =
  'absolute inset-0 *:size-full [&>img]:object-cover [&>video]:object-cover ' +
  'motion-safe:[&_img]:transition-transform motion-safe:[&_img]:duration-500 ' +
  'motion-safe:[&_video]:transition-transform motion-safe:[&_video]:duration-500 ' +
  'motion-safe:group-hover/media-card:[&_img]:scale-105 motion-safe:group-hover/media-card:[&_video]:scale-105';

/** Contains the classes that draw the media of a dimmed card in grayscale. */
export const MediaCardDimmedClass = '[&_img]:grayscale [&_video]:grayscale';

/** Contains the classes of the soft tile shown without media. */
export const MediaCardFallbackClass =
  'absolute inset-0 grid place-items-center bg-gradient-to-br from-primary-soft to-muted text-muted-foreground';

/* The blur is the panel's child, so it follows the text: full strength to `2rem` above it, then faded by the mask. */

/** Contains the classes of the blurred wash behind the text. */
export const MediaCardBlurClass =
  'pointer-events-none absolute inset-x-0 -top-8 bottom-0 -z-10 bg-gradient-to-t from-shade-80 via-shade-45 ' +
  `to-transparent ${SurfaceBlur.Xl} [-webkit-mask-image:linear-gradient(to_top,black_calc(100%_-_2rem),transparent)] ` +
  '[mask-image:linear-gradient(to_top,black_calc(100%_-_2rem),transparent)]';

/* A dark stage in both themes; any card link inside stretches up over the whole card, which clips it. */

/** Contains the classes of the text panel. */
export const MediaCardPanelClass =
  'dark relative z-10 flex min-w-0 shrink-0 flex-col justify-end px-4 pb-4 text-white ' +
  '[&_[data-card-link]::after]:inset-x-0 [&_[data-card-link]::after]:-top-[100rem] ' +
  '[&_[data-card-link]::after]:bottom-0';

/** Contains the classes of the text, which alone is cut when the panel meets its cap. */
export const MediaCardTextClass = 'flex min-h-0 min-w-0 flex-col justify-end gap-2 overflow-hidden';
