import { FocusRing, tv } from '../../../foundation/styles';
import { ReadOnlyLook } from '../InputStyles';

/** Defines what a drag over the drop zone would do. */
export const DragState = {
  /** Refers to no drag. */
  Idle: 'idle',
  /** Refers to files the zone takes. */
  Over: 'over',
  /** Refers to files of a type it refuses. */
  Reject: 'reject',
} as const;

export type DragState = (typeof DragState)[keyof typeof DragState];

/** Contains the classes of the drop zone and its parts. */
export const fileUploadPickerVariants = tv({
  slots: {
    zone: [
      'flex flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed border-input bg-background px-6 py-10 text-center text-sm text-muted-foreground transition-colors',
      'hover:border-border-strong active:border-border-strong hover:bg-muted/40 active:bg-muted/40',
      FocusRing.Ring,
      ReadOnlyLook,
    ],
    icon: 'text-muted-foreground',
    label: 'font-medium text-foreground',
  },
  variants: {
    isOver: {
      true: { zone: 'border-primary bg-primary-soft/30 text-foreground', icon: 'text-primary-soft-foreground' },
    },
    isRefusing: {
      true: {
        zone: 'border-destructive bg-destructive-soft/30 text-destructive-soft-foreground',
        icon: 'text-destructive-soft-foreground',
      },
      false: { zone: 'readonly:hover:border-input readonly:active:border-input' },
    },
    isDisabled: {
      true: {
        zone: 'cursor-not-allowed opacity-60 hover:border-input active:border-input hover:bg-background active:bg-background',
      },
    },
    isReadOnly: { true: { label: 'text-muted-foreground' } },
  },
});
