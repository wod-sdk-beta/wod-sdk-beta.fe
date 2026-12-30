import { tv, type VariantProps } from '../../../foundation/styles';
import type { AssertExact } from '../../../foundation/styles/Tv';

/** Defines the visual state of a listbox item. */
export const ListboxPickerItemState = {
  /** Refers to the resting item. */
  Default: 'default',
  /** Refers to the highlighted item. */
  Active: 'active',
  /** Refers to a selected item. */
  Selected: 'selected',
  /** Refers to a disabled item. */
  Disabled: 'disabled',
} as const;

export type ListboxPickerItemState = (typeof ListboxPickerItemState)[keyof typeof ListboxPickerItemState];

/** Contains the list's layout; its surface comes from `surfaceVariants`. */
export const listboxVariants = tv({
  base: 'flex max-h-72 flex-col gap-0.5 overflow-y-auto text-sm outline-hidden',
});

/** Contains the row's look: 32px under a fine pointer and at least 44px under a finger, as a menu row. */
export const listboxItemVariants = tv({
  base: 'relative flex cursor-default select-none items-center gap-2 rounded-sm px-2 py-1.5 text-sm outline-hidden pointer-coarse:min-h-11',
  variants: {
    state: {
      default: 'text-popover-foreground',
      active: 'bg-muted text-foreground',
      selected: 'bg-primary-soft text-primary-soft-foreground',
      disabled: 'pointer-events-none opacity-50',
    },
  },
  defaultVariants: { state: 'default' },
});

export const listboxGroupLabelVariants = tv({
  base: 'px-2 py-1.5 text-xs font-semibold text-muted-foreground',
});

export const listboxSeparatorVariants = tv({
  base: '-mx-1 my-1 h-px bg-border',
});

export const listboxEmptyVariants = tv({
  base: 'px-2 py-6 text-center text-sm text-muted-foreground',
});

const _assertListboxItemState: AssertExact<
  ListboxPickerItemState,
  NonNullable<VariantProps<typeof listboxItemVariants>['state']>
> = true;
void _assertListboxItemState;
