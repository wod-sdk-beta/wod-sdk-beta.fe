/* The group composes its look with `cn()`, so its enums are plain prop vocabularies beside the class tables. */

/** Defines the ToggleGroup visual style. */
export const ToggleGroupVariant = {
  /** Refers to a standard button row/column (borders + attached radii). */
  Default: 'default',
  /** Refers to an iOS-style connected pill row on a muted track (active segment lifts). */
  Segmented: 'segmented',
  /** Refers to individually-separated rounded pills (each item its own detached pill). */
  Pill: 'pill',
} as const;

export type ToggleGroupVariant = (typeof ToggleGroupVariant)[keyof typeof ToggleGroupVariant];

/* The gap cap keeps each item's touch hit area off its neighbours', along the axis the items line up on. */
/* The last item is counted without the hidden reset inputs and read-only hints the items render after themselves. */
/** Contains the joins of the items per orientation, attached or apart. */
export const ToggleGroupJoinClass = {
  attachedRow:
    '[&>*]:rounded-none [&>*:first-child]:rounded-s-md [&>*:nth-last-child(1_of_:not(input,span))]:rounded-e-md [&>*:not(:first-child)]:-ms-px [--coarse-hit-gap-x:0px]',
  attachedColumn:
    '[&>*]:rounded-none [&>*:first-child]:rounded-t-md [&>*:nth-last-child(1_of_:not(input,span))]:rounded-b-md [&>*:not(:first-child)]:-mt-px [--coarse-hit-gap-y:0px]',
  apartRow: 'gap-2 [--coarse-hit-gap-x:10px]',
  apartColumn: 'gap-2 [--coarse-hit-gap-y:10px]',
} as const;

/** Contains the muted track of the segmented look; the active segment lifts to a `background` surface. */
export const ToggleGroupSegmentedClass = [
  'rounded-md bg-muted p-1',
  '[&>*]:rounded-md! [&>*]:ms-0! [&>*]:border-transparent! [&>*]:bg-transparent!',
  '[&>*[data-pressed=true]]:bg-background! [&>*[data-pressed=true]]:text-foreground! [&>*[data-pressed=true]]:shadow-sm',
].join(' ');

/** Contains the lift every segment takes in skeleton mode, so its label bar reads against the track. */
export const ToggleGroupSkeletonClass = '[&>*]:bg-background!';

/** Contains the detached pills; a pill marked `data-toggle-label` shows its label pressed, on hover or on focus. */
export const ToggleGroupPillClass = [
  '[&>*]:rounded-full!',
  /* Only pills with the marker change; on touch their labels stay inline. */
  '[@media(hover:hover)]:[&>[data-pressed=false]:has([data-toggle-label])]:relative',
  '[@media(hover:hover)]:[&>[data-pressed=false]_[data-toggle-label]]:pointer-events-none',
  '[@media(hover:hover)]:[&>[data-pressed=false]_[data-toggle-label]]:invisible',
  '[@media(hover:hover)]:[&>[data-pressed=false]_[data-toggle-label]]:absolute',
  '[@media(hover:hover)]:[&>[data-pressed=false]_[data-toggle-label]]:start-0',
  '[@media(hover:hover)]:[&>[data-pressed=false]_[data-toggle-label]]:top-full',
  '[@media(hover:hover)]:[&>[data-pressed=false]_[data-toggle-label]]:z-10',
  '[@media(hover:hover)]:[&>[data-pressed=false]_[data-toggle-label]]:mt-1',
  '[@media(hover:hover)]:[&>[data-pressed=false]_[data-toggle-label]]:whitespace-nowrap',
  '[@media(hover:hover)]:[&>[data-pressed=false]_[data-toggle-label]]:rounded-md',
  '[@media(hover:hover)]:[&>[data-pressed=false]_[data-toggle-label]]:bg-popover',
  '[@media(hover:hover)]:[&>[data-pressed=false]_[data-toggle-label]]:px-2',
  '[@media(hover:hover)]:[&>[data-pressed=false]_[data-toggle-label]]:py-1',
  '[@media(hover:hover)]:[&>[data-pressed=false]_[data-toggle-label]]:text-popover-foreground',
  '[@media(hover:hover)]:[&>[data-pressed=false]_[data-toggle-label]]:shadow-md',
  '[@media(hover:hover)]:[&>[data-pressed=false]:is(:hover,:focus-visible)_[data-toggle-label]]:visible',
].join(' ');

/** Contains the equal-width tiles: every item shares the row or column. */
export const ToggleGroupEqualWidthClass = '[&>*]:flex-1 [&>*]:basis-0';
