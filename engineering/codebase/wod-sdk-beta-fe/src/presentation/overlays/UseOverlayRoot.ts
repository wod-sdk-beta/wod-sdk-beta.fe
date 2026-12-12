import { computed, shallowRef, type ComputedRef, type Ref, type ShallowRef } from 'vue';
import { useId } from '../../foundation/identifiers';
import { useControlled } from '../../foundation/state';

/** The props every overlay root shares; the dismiss pairs are the canonical flag and its deprecated alias. */
export interface OverlayRootProps {
  /** The open state, controlled. */
  readonly open?: boolean;
  /** The initial open state when uncontrolled. */
  readonly defaultOpen?: boolean;
  readonly canDismissOnOutsideClick?: boolean;
  /** @deprecated Use `canDismissOnOutsideClick`. */
  readonly dismissOnOutsideClick?: boolean;
  readonly canDismissOnEscape?: boolean;
  /** @deprecated Use `canDismissOnEscape`. */
  readonly dismissOnEscape?: boolean;
}

/** What a trigger needs of its root: the open state and the element that anchors the panel and takes focus back. */
export interface OverlayContext {
  /** The resolved open state. Writable — an assignment routes through `setOpen`. */
  open: Ref<boolean>;
  setOpen: (open: boolean) => void;
  /** The trigger element — the positioning anchor and the focus-return target. */
  triggerEl: ShallowRef<HTMLElement | null>;
}

/** The root state shared by `Modal`, `Drawer` and `Popover`; a child reads the live refs without a root re-render. */
export interface OverlayRoot extends OverlayContext {
  dismissOnOutsideClick: ComputedRef<boolean>;
  dismissOnEscape: ComputedRef<boolean>;
}

/** The root state plus the title and description ids of a dialog. */
export interface OverlayRootWithIds extends OverlayRoot {
  titleId: string;
  descriptionId: string;
}

interface OverlayRootOptions {
  /** Draws a `{idPrefix}-title` and a `{idPrefix}-description` id for the dialog's name and description. */
  readonly idPrefix?: string;
}

type OverlayRootEmit = (event: 'update:open', open: boolean) => void;

/**
 * Owns the open state, the trigger element and the dismiss flags of an overlay root, and the dialog ids when `idPrefix`
 * is given. The canonical `canDismissOn*` wins over the deprecated `dismissOn*` alias; both default to `true`.
 *
 * Must be called during `setup()`. Keep `open: undefined` as the prop default so an absent prop cannot read as `false`.
 */
export function useOverlayRoot(
  props: OverlayRootProps,
  emit: OverlayRootEmit,
  options: { readonly idPrefix: string },
): OverlayRootWithIds;
export function useOverlayRoot(
  props: OverlayRootProps,
  emit: OverlayRootEmit,
  options?: OverlayRootOptions,
): OverlayRoot;
export function useOverlayRoot(
  props: OverlayRootProps,
  emit: OverlayRootEmit,
  options: OverlayRootOptions = {},
): OverlayRoot | OverlayRootWithIds {
  const controlled = useControlled<boolean>({
    controlled: () => props.open,
    default: () => props.defaultOpen ?? false,
    onChange: (value) => {
      emit('update:open', value);
    },
  });

  const root: OverlayRoot = {
    open: controlled.value,
    setOpen: controlled.setValue,
    triggerEl: shallowRef<HTMLElement | null>(null),
    dismissOnOutsideClick: computed(() => props.canDismissOnOutsideClick ?? props.dismissOnOutsideClick ?? true),
    dismissOnEscape: computed(() => props.canDismissOnEscape ?? props.dismissOnEscape ?? true),
  };
  if (options.idPrefix === undefined) return root;
  return {
    ...root,
    titleId: useId(`${options.idPrefix}-title`),
    descriptionId: useId(`${options.idPrefix}-description`),
  };
}
