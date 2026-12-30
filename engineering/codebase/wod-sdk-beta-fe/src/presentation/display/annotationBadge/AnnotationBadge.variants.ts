/** Defines the AnnotationBadge highlight tone. */
export const AnnotationTone = {
  /** Refers to an informational note. */
  Note: 'note',
  /** Refers to a comment. */
  Comment: 'comment',
  /** Refers to a suggestion. */
  Suggestion: 'suggestion',
  /** Refers to a flagged issue. */
  Issue: 'issue',
  /** Refers to a resolved annotation. */
  Resolved: 'resolved',
} as const;

export type AnnotationTone = (typeof AnnotationTone)[keyof typeof AnnotationTone];

/** Contains the fill and underline of a marked passage per tone. */
export const AnnotationHighlightClass: Readonly<Record<AnnotationTone, string>> = {
  [AnnotationTone.Note]: 'bg-info-soft/60 decoration-info',
  [AnnotationTone.Comment]: 'bg-primary-soft/60 decoration-primary',
  [AnnotationTone.Suggestion]: 'bg-success-soft/60 decoration-success',
  [AnnotationTone.Issue]: 'bg-destructive-soft/60 decoration-destructive',
  [AnnotationTone.Resolved]: 'bg-muted decoration-muted-foreground',
};

/** Contains the pin's fill per tone. */
export const AnnotationPinToneClass: Readonly<Record<AnnotationTone, string>> = {
  [AnnotationTone.Note]: 'bg-info text-info-foreground',
  [AnnotationTone.Comment]: 'bg-primary text-primary-foreground',
  [AnnotationTone.Suggestion]: 'bg-success text-success-foreground',
  [AnnotationTone.Issue]: 'bg-destructive text-destructive-foreground',
  [AnnotationTone.Resolved]: 'bg-muted-foreground text-background',
};

/** Contains the classes of the pin, before its tone. */
export const AnnotationPinClass =
  'inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full px-1 text-[10px] font-semibold leading-none';

/** Contains the classes of the button around a bare pin. */
export const AnnotationPinButtonClass =
  'inline-flex items-center gap-1 align-middle rounded-full ring-1 ring-transparent transition-shadow';

/** Contains the classes of the button around a marked passage, before its tone. */
export const AnnotationMarkClass = [
  'group inline-flex items-baseline gap-1 align-baseline rounded-sm px-0.5 transition-colors',
  'underline decoration-2 underline-offset-4',
];
