import { Severity } from '../../../foundation/styles';

/** Contains the countdown ring's arc stroke per severity — the countdown bar's tones. */
export const ToastRingStrokeClass: Readonly<Record<Severity, string>> = {
  [Severity.Neutral]: 'stroke-primary',
  [Severity.Info]: 'stroke-info',
  [Severity.Success]: 'stroke-success',
  [Severity.Warning]: 'stroke-warning',
  [Severity.Danger]: 'stroke-destructive',
};
