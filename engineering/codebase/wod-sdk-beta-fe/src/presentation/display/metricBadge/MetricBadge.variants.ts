import { Severity, Size, type CompactSize } from '../../../foundation/styles';

/** Contains the icon and value colours per tone, on the soft-foreground text tokens that hold AA. */
export const MetricBadgeToneClass: Readonly<Record<Severity, { readonly icon: string; readonly value: string }>> = {
  [Severity.Neutral]: { icon: 'text-muted-foreground', value: 'text-foreground' },
  [Severity.Success]: { icon: 'text-success-soft-foreground', value: 'text-success-soft-foreground' },
  [Severity.Warning]: { icon: 'text-warning-soft-foreground', value: 'text-warning-soft-foreground' },
  [Severity.Danger]: { icon: 'text-destructive-soft-foreground', value: 'text-destructive-soft-foreground' },
  [Severity.Info]: { icon: 'text-info-soft-foreground', value: 'text-info-soft-foreground' },
};

/** Contains the gap and type sizes per size. */
export const MetricBadgeSizeClass: Readonly<
  Record<CompactSize, { readonly wrapper: string; readonly label: string; readonly value: string }>
> = {
  [Size.Xs]: { wrapper: 'gap-1 text-[10px]', label: 'text-[10px]', value: 'text-xs' },
  [Size.Sm]: { wrapper: 'gap-1.5 text-xs', label: 'text-xs', value: 'text-xs' },
  [Size.Md]: { wrapper: 'gap-2 text-sm', label: 'text-xs', value: 'text-sm' },
};

/** Contains the pixel size of the `icon` prop's glyph per size (px). */
export const MetricBadgeIconSize: Readonly<Record<CompactSize, number>> = {
  [Size.Xs]: 10,
  [Size.Sm]: 12,
  [Size.Md]: 14,
};
