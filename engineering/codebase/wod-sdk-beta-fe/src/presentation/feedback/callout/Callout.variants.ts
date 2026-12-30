import { Severity } from '../../../foundation/styles';

/** Contains the leading rule each severity paints a callout with. */
export const CalloutSeverityClass: Readonly<Record<Severity, string>> = {
  [Severity.Info]: 'border-s-info text-foreground',
  [Severity.Success]: 'border-s-success text-foreground',
  [Severity.Warning]: 'border-s-warning text-foreground',
  [Severity.Danger]: 'border-s-destructive text-foreground',
  [Severity.Neutral]: 'border-s-border text-foreground',
};
