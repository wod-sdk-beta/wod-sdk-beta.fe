import { CoarseHitArea } from '../../../foundation/styles';

/** The focus ring the trigger and every entry share; the outline is off in every state, unlike `FocusRing.Ring`. */
const FocusClass = 'outline-hidden focus-visible:ring-2 focus-visible:ring-ring';

/** The timing the trigger's parts share. */
const MotionClass = 'motion-safe:duration-(--duration-base) motion-safe:ease-(--ease-out)';

/** The classes of the trigger, tinted while its panel is open. */
export const TriggerClass = [
  'group/app-switcher inline-flex min-h-11 min-w-0 max-w-full shrink-0 items-center rounded-xl border p-1',
  'border-transparent text-start text-foreground motion-safe:transition-colors',
  MotionClass,
  'hover:border-primary/15 active:border-primary/15 hover:bg-primary-soft active:bg-primary-soft',
  'data-[state=open]:border-primary/15 data-[state=open]:bg-primary-soft',
  FocusClass,
];

/** The classes of the trigger's text, which folds away sideways in the compact state. */
export const TriggerTextClass = `grid min-w-0 motion-safe:transition-[grid-template-columns,opacity] ${MotionClass}`;

/** The classes of the trigger's chevron, which turns over while the panel is open. */
export const ChevronClass = `shrink-0 text-muted-foreground group-data-[state=open]/app-switcher:rotate-180 motion-safe:transition-transform ${MotionClass}`;

/** The classes of the small capitals over the apps and the sites. */
export const HeadingClass = 'px-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground';

/** The classes of an app in the panel. */
export const TileClass = `flex min-h-14 w-full items-center gap-3 rounded-xl px-2.5 py-2 text-start transition-colors motion-reduce:transition-none ${FocusClass}`;

/** The classes of the box around an app's icon or initial. */
export const TileIconClass =
  'grid size-9 shrink-0 place-items-center rounded-lg border text-sm font-semibold forced-colors:border-[CanvasText]';

/** The classes of a site link in the panel. */
export const SiteClass = `relative inline-flex min-h-9 items-center gap-1.5 rounded-lg border px-3 text-sm transition-colors motion-reduce:transition-none max-lg:min-h-10 ${CoarseHitArea.After} ${FocusClass}`;

/** The classes of a site link, against the marker of the open site. */
export const OtherSiteClass =
  'border-border text-muted-foreground hover:border-input active:border-input hover:text-foreground active:text-foreground';
