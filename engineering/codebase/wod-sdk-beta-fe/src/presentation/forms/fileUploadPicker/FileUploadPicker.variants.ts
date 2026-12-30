import { FocusRing, tv } from '../../../foundation/styles';
import { FileDropOverIconLook, FileDropOverLook, FileDropRefusingLook } from '../FileDropStyles';
import { ReadOnlyLook } from '../InputStyles';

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
    isOver: { true: { zone: FileDropOverLook, icon: FileDropOverIconLook } },
    isRefusing: {
      true: { zone: FileDropRefusingLook, icon: 'text-destructive-soft-foreground' },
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
