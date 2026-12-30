import { cn, Size, tv } from '../../../foundation/styles';
import { inputBaseVariants } from '../InputStyles';

/** Styles the frame: the medium input step, border included, which its parts fill. */
export const phoneInputFrameVariants = tv({
  base: 'inline-flex h-10 items-stretch overflow-hidden rounded-md border bg-background pointer-coarse:h-11',
  variants: {
    isInvalid: { true: 'border-destructive', false: 'border-input' },
    isDisabled: { true: 'opacity-60' },
    isReadOnly: { true: 'bg-muted text-muted-foreground' },
  },
});

/** Styles the country select; a native `<select>` has no `readonly`, so a read-only one rests as disabled. */
export const phoneInputCountryVariants = tv({
  base: 'h-full cursor-pointer border-e border-input bg-card ps-2 pe-1 text-sm pointer-coarse:text-base outline-hidden focus-visible:ring-2 focus-visible:ring-ring',
  variants: { isReadOnly: { true: 'cursor-default bg-muted text-muted-foreground' } },
});

/** Styles the flag and dial code shown as text when one country leaves nothing to pick. */
export const phoneInputPrefixVariants = tv({
  base: 'flex h-full items-center border-e border-input bg-card px-2 text-sm',
  variants: { isReadOnly: { true: 'bg-muted text-muted-foreground' } },
});

/** Contains the classes of the number field, which takes the frame's height and draws no box of its own. */
export const PhoneInputFieldClass = cn(
  inputBaseVariants({ size: Size.Md }),
  'h-full rounded-none border-0 focus-visible:ring-0 readonly:focus-visible:ring-0 pointer-coarse:min-h-0',
);
