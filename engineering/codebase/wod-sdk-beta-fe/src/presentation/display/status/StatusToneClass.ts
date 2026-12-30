import { Severity } from '../../../foundation/styles';

/** Contains the dot fill of each status tone, kept visible under forced colours. */
export const StatusToneClass: Readonly<Record<Severity, string>> = {
  [Severity.Neutral]: 'bg-muted-foreground forced-colors:bg-[CanvasText]',
  [Severity.Info]: 'bg-info forced-colors:bg-[CanvasText]',
  [Severity.Success]: 'bg-success forced-colors:bg-[CanvasText]',
  [Severity.Warning]: 'bg-warning forced-colors:bg-[CanvasText]',
  [Severity.Danger]: 'bg-destructive forced-colors:bg-[CanvasText]',
};
