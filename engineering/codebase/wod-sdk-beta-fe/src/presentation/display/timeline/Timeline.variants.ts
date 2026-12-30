import type { Tone } from '../../../foundation/styles';

/** Contains the node marker's colours per tone. */
export const MarkerToneClass: Record<Tone, string> = {
  neutral: 'bg-muted text-muted-foreground border-border',
  primary: 'bg-primary text-primary-foreground border-primary',
  success: 'bg-success text-success-foreground border-success',
  warning: 'bg-warning text-warning-foreground border-warning',
  danger: 'bg-destructive text-destructive-foreground border-destructive',
  info: 'bg-info text-info-foreground border-info',
};

/** Contains the classes of the node marker, before its tone colours. */
export const TimelineMarkerClass = 'relative z-raised grid h-7 w-7 place-items-center rounded-full border-2';

/* Both connectors hide in the last row of their own timeline only, so a nested one keeps its lines. */

/** Contains the classes of the connector that leaves a marker and reaches the next one. */
export const TimelineConnectorClass =
  'absolute left-1/2 top-7 h-full w-px -translate-x-1/2 bg-border [li:last-child>div>&]:hidden';

/** Contains the classes of the connector under an avatar, whose height the row does not know. */
export const TimelineAvatarConnectorClass = 'mt-1 w-px flex-1 bg-border [li:last-child>div>&]:hidden';

/** Contains the classes of the muted time after an activity sentence. */
export const TimelineTimestampClass = 'ms-2 text-xs text-muted-foreground';

/** Contains the classes of the boxed preview under a row's content. */
export const TimelinePreviewClass =
  'mt-1.5 rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground';

/** Contains the classes of the actions row under a row's content. */
export const TimelineActionsClass = 'mt-1 flex items-center gap-3 text-xs text-muted-foreground';
