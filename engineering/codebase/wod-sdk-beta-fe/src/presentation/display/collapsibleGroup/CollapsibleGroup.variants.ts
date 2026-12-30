/** Contains the classes of a pane that grows from zero height while its `data-state` is open. */
export const CollapsePaneClass =
  'grid grid-rows-[0fr] motion-safe:transition-[grid-template-rows] data-[state=open]:grid-rows-[1fr] ' +
  'motion-safe:duration-(--duration-base) motion-safe:ease-(--ease-out)';

/** Contains the classes of the track that clips a pane's content while the pane collapses. */
export const CollapseTrackClass = 'min-h-0 overflow-hidden';

/** Contains the classes a fading pane adds, which show its track while the pane is open. */
export const CollapseFadePaneClass = '[&[data-state=open]>div]:opacity-100';

/** Contains the classes of a track that fades its content in with the pane's height. */
export const CollapseFadeTrackClass =
  'opacity-0 motion-safe:transition-opacity motion-safe:duration-(--duration-base) motion-safe:ease-(--ease-out)';
