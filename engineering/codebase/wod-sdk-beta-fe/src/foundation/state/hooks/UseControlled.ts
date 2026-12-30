import {
  computed,
  getCurrentInstance,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type ShallowRef,
  type WritableComputedRef,
} from 'vue';

/** Configures {@link useControlled}. */
export interface UseControlledOptions<T> {
  /** The caller's value; `undefined` leaves the state uncontrolled. */
  readonly controlled: MaybeRefOrGetter<T | undefined>;

  /** The value an uncontrolled state starts from, read once. */
  readonly default: MaybeRefOrGetter<T>;

  /** Fires with each distinct value set. */
  readonly onChange?: (value: T) => void;
}

/** The controlled/uncontrolled handle — a writable value plus the explicit setter it delegates to. */
export interface ControlledValue<T> {
  /** The resolved value; assigning it runs `setValue`, so it drops into `v-model`. */
  readonly value: WritableComputedRef<T>;

  /** Sets the next value — updates internal state when uncontrolled, and emits `onChange` only for a distinct value. */
  readonly setValue: (value: T) => void;

  /** True while `controlled` resolves to a defined value. */
  readonly isControlled: boolean;

  /** Requests the starting value, through the same ownership path as a user's edit. */
  readonly reset: () => void;
}

/** Matches the props that seed a state, such as `defaultValue` and `default-open`. */
const DefaultPropRegex = /^default[-A-Z]/;

/** Returns whether the seed came from the caller: read from a `default*` prop, or handed over outside a component. */
function isSeedGiven(seed: unknown): boolean {
  const instance = getCurrentInstance();
  if (!instance) return true;
  return Object.entries(instance.vnode.props ?? {}).some(
    ([name, value]) => value != null && DefaultPropRegex.test(name) && Object.is(value, seed),
  );
}

/**
 * A defined `controlled` value owns the state; see `UseControlled.spec.md`.
 * @remarks `default` is read once and is what the control returns to when the owner clears.
 */
export function useControlled<T>({
  controlled,
  default: defaultValue,
  onChange,
}: UseControlledOptions<T>): ControlledValue<T> {
  // Cast, since `shallowRef`'s conditional return type leaves `.value` unassignable for an open `T`.
  const seed = toValue(defaultValue);
  const own = shallowRef(seed) as ShallowRef<T>;
  const external = (): T | undefined => toValue(controlled);
  // An owned value whose caller names no default starts from the owner's first value, as a native input does.
  const first = external();
  const start = first === undefined || isSeedGiven(seed) ? seed : first;

  // An owner that clears its value hands the control back to the default, never to a stale own edit.
  watch(
    external,
    (next, previous) => {
      if (next === undefined && previous !== undefined) own.value = seed;
    },
    { flush: 'sync' },
  );

  const setValue = (next: T): void => {
    if (Object.is(value.value, next)) return;
    if (external() === undefined) own.value = next;
    onChange?.(next);
  };

  const value = computed<T>({
    get: () => {
      const owner = external();
      return owner === undefined ? own.value : owner;
    },
    set: setValue,
  });

  return {
    value,
    setValue,
    get isControlled() {
      return external() !== undefined;
    },
    reset: () => setValue(start),
  };
}
