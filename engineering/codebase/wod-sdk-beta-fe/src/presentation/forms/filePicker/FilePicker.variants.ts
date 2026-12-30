import { FocusRing, Size, tv } from '../../../foundation/styles';
import { FileDropOverLook, FileDropRefusingLook } from '../FileDropStyles';
import { ReadOnlyLook } from '../InputStyles';

/** Contains the classes of the file picker's button; `isOver` and `isRefusing` tell what a drag over it would do. */
export const filePickerButtonVariants = tv({
  base: [
    'inline-flex items-center gap-2 rounded-md border border-input bg-background font-medium text-foreground transition-colors',
    'hover:bg-muted active:bg-muted disabled:cursor-not-allowed disabled:opacity-50',
    FocusRing.Ring,
    ReadOnlyLook,
    'readonly:hover:border-input readonly:active:border-input',
  ],
  variants: {
    size: {
      [Size.Sm]: 'h-8 px-3 text-sm',
      [Size.Md]: 'h-10 px-4 text-sm',
      [Size.Lg]: 'h-12 px-6 text-base',
    },
    isOver: { true: FileDropOverLook },
    isRefusing: { true: FileDropRefusingLook },
  },
  defaultVariants: { size: Size.Md },
});
