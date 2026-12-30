import { CircleCheck, CircleX, Info, TriangleAlert } from 'lucide-vue-next';
import { Severity } from '../styles';
import type { IconAdapter } from './icon';

/** The glyph of each severity, a shape per tone so colour is never the only cue; `neutral` has none. */
export const SeverityIcons: Readonly<Record<Severity, IconAdapter | null>> = Object.freeze({
  [Severity.Neutral]: null,
  [Severity.Info]: Info,
  [Severity.Success]: CircleCheck,
  [Severity.Warning]: TriangleAlert,
  [Severity.Danger]: CircleX,
});

/** Provides the text colour each severity glyph takes — the tones' `-soft-foreground` text tokens. */
export const SeverityIconClasses: Readonly<Record<Severity, string>> = Object.freeze({
  [Severity.Neutral]: 'text-muted-foreground',
  [Severity.Info]: 'text-info-soft-foreground',
  [Severity.Success]: 'text-success-soft-foreground',
  [Severity.Warning]: 'text-warning-soft-foreground',
  [Severity.Danger]: 'text-destructive-soft-foreground',
});
