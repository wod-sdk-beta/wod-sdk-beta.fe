import { computed, shallowRef, type ComputedRef, type ShallowRef } from 'vue';
import { useId } from '../../foundation/identifiers';
import { useOpenState, type OpenStateHandle, type OpenStateProps } from '../../foundation/state';

/** Defines the props every overlay root shares. */
export interface OverlayRootProps extends OpenStateProps {
  /** Closes on a click outside the panel. Default `true`. */
  readonly canDismissOnOutsideClick?: boolean;

  /** Closes on Escape. Default `true`. */
  readonly canDismissOnEscape?: boolean;
}

/** Defines what a trigger needs of its root. */
export interface OverlayContext extends OpenStateHandle {
  /** The trigger element: it anchors the panel and takes focus back. */
  readonly triggerEl: ShallowRef<HTMLElement | null>;
}

/** Defines the root state a panel and its trigger read. */
export interface OverlayRoot extends OverlayContext {
  readonly dismissOnOutsideClick: ComputedRef<boolean>;
  readonly dismissOnEscape: ComputedRef<boolean>;
}

/** Defines the root state of a dialog, with the ids of its title and description. */
export interface OverlayRootWithIds extends OverlayRoot {
  readonly titleId: string;
  readonly descriptionId: string;
}

/** @internal Defines the options of an overlay root. */
interface OverlayRootOptions {
  /** Starts the title and description ids, which are drawn only with it. */
  readonly idPrefix?: string;
}

/** @internal Defines the emit an overlay root reports through. */
type OverlayRootEmit = (event: 'update:open', open: boolean) => void;

/** Owns the open state, the trigger element and the dismiss flags of an overlay; keep `open: undefined` as default. */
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
  const root: OverlayRoot = {
    ...useOpenState(props, emit),
    triggerEl: shallowRef<HTMLElement | null>(null),
    dismissOnOutsideClick: computed(() => props.canDismissOnOutsideClick ?? true),
    dismissOnEscape: computed(() => props.canDismissOnEscape ?? true),
  };
  if (options.idPrefix === undefined) return root;
  return {
    ...root,
    titleId: useId(`${options.idPrefix}-title`),
    descriptionId: useId(`${options.idPrefix}-description`),
  };
}
