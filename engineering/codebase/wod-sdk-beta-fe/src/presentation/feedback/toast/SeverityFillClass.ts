import { Severity } from '../../../foundation/styles';

/** Contains the fill each severity paints a toast's bars with; the neutral bar uses the brand primary. */
export const SeverityFillClass: Readonly<Record<Severity, string>> = {
  [Severity.Neutral]: 'bg-primary',
  [Severity.Info]: 'bg-info',
  [Severity.Success]: 'bg-success',
  [Severity.Warning]: 'bg-warning',
  [Severity.Danger]: 'bg-destructive',
};
