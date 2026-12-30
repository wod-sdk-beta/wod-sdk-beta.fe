import type { WritableComputedRef } from 'vue';
import { useControlled } from './UseControlled';

/** Defines the props of a component that opens and closes. */
export interface OpenStateProps {
  /** The open state, controlled. */
  readonly open?: boolean;

  /** The initial open state when uncontrolled. Default false. */
  readonly defaultOpen?: boolean;
}

/** Defines the open state a component reads and requests. */
export interface OpenStateHandle {
  /** The resolved open state. Writable: an assignment routes through `setOpen`. */
  readonly open: WritableComputedRef<boolean>;

  /** Requests the next open state and emits `update:open` when it differs. */
  readonly setOpen: (open: boolean) => void;
}

/** Resolves a component's open state from its `open` and `defaultOpen` props; keep `open: undefined` as the default. */
export function useOpenState(
  props: OpenStateProps,
  emit: (event: 'update:open', open: boolean) => void,
): OpenStateHandle {
  const { value: open, setValue: setOpen } = useControlled<boolean>({
    controlled: () => props.open,
    default: () => props.defaultOpen ?? false,
    onChange: (next) => emit('update:open', next),
  });
  return { open, setOpen };
}
