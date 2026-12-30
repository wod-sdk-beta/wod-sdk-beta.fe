import {
  computed,
  inject,
  provide,
  ref,
  toValue,
  watch,
  type ComputedRef,
  type InjectionKey,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue';

import { createFlagClient, type FlagClient } from '../FlagClient';
import type { FlagScalar, FlagScalarValue, FlagObjectDecoder, JsonObject, EvaluationContext } from '../FlagTypes';

/* The Vue bindings over `FlagClient`, which also work with no provider mounted. */

/** The active client plus the counter that re-evaluates consumers when the evaluation context moves. */
interface FlagsContextValue {
  /** The client in force. A computed, so a swapped `client` prop still reaches every consumer. */
  readonly client: ComputedRef<FlagClient>;

  /** Bumped on every context change — what invalidates each `useFlag` computed. */
  readonly revision: Ref<number>;
}

/** Not exported from the barrel. */
const FlagsKey: InjectionKey<FlagsContextValue> = Symbol('wod.flags');

/** Gives an app without a `FlagsProvider` an empty client of its own. */
function standaloneContext(): FlagsContextValue {
  const client = createFlagClient();
  return { client: computed(() => client), revision: ref(0) };
}

/**
 * Provides a client to the subtree, re-subscribing when the active client is swapped.
 * @remarks Pass a getter so the active client stays tracked.
 */
export function provideFlags(client: MaybeRefOrGetter<FlagClient>): void {
  const active = computed(() => toValue(client));
  const revision = ref(0);

  // `subscribe` touches no browser global, so `immediate` is safe under SSR.
  watch(
    active,
    (current, _previous, onCleanup) => {
      onCleanup(current.subscribe(() => (revision.value += 1)));
    },
    { immediate: true },
  );

  provide(FlagsKey, { client: active, revision });
}

/** Resolves the surrounding flags context, or the standalone fallback when no provider is mounted. */
function resolveFlags(): FlagsContextValue {
  return inject(FlagsKey, standaloneContext, true);
}

/** Reads the flag client; for a value that follows context changes use {@link useFlag}. */
export function useFlags(): FlagClient {
  const { client } = resolveFlags();
  return {
    get provider() {
      return client.value.provider;
    },
    getBoolean: (...args) => client.value.getBoolean(...args),
    getString: (...args) => client.value.getString(...args),
    getNumber: (...args) => client.value.getNumber(...args),
    getObject<TValue extends JsonObject>(
      key: string,
      fallback: TValue,
      decode: FlagObjectDecoder<TValue>,
      context?: EvaluationContext,
    ): TValue {
      return client.value.getObject(key, fallback, decode, context);
    },
    evaluateBoolean: (...args) => client.value.evaluateBoolean(...args),
    evaluateString: (...args) => client.value.evaluateString(...args),
    evaluateNumber: (...args) => client.value.evaluateNumber(...args),
    evaluateObject<TValue extends JsonObject>(
      key: string,
      fallback: TValue,
      decode: FlagObjectDecoder<TValue>,
      context?: EvaluationContext,
    ) {
      return client.value.evaluateObject(key, fallback, decode, context);
    },
    getValue<TValue extends FlagScalar>(
      key: string,
      fallback: TValue,
      context?: EvaluationContext,
    ): FlagScalarValue<TValue> {
      return client.value.getValue(key, fallback, context);
    },
    evaluate<TValue extends FlagScalar>(key: string, fallback: TValue, context?: EvaluationContext) {
      return client.value.evaluate(key, fallback, context);
    },
    getContext: () => client.value.getContext(),
    setContext: (context) => client.value.setContext(context),
    subscribe: (listener) =>
      watch(
        client,
        (current, _previous, cleanup) => {
          cleanup(current.subscribe(listener));
        },
        { immediate: true, flush: 'sync' },
      ),
  };
}

/**
 * Reads one flag, re-evaluated on context, key or default changes, typed by `defaultValue`.
 * @remarks Object flags use `useObjectFlag` with a decoder.
 */
export function useFlag<TValue extends FlagScalar>(
  key: MaybeRefOrGetter<string>,
  defaultValue: MaybeRefOrGetter<TValue>,
): ComputedRef<FlagScalarValue<TValue>> {
  const { client, revision } = resolveFlags();
  return computed<FlagScalarValue<TValue>>(() => {
    // Reading `revision` subscribes this flag to context changes.
    void revision.value;
    return client.value.getValue(toValue(key), toValue(defaultValue));
  });
}

/** Reads a decoded object flag reactively, falling back when its wire shape is invalid. */
export function useObjectFlag<TValue extends JsonObject>(
  key: MaybeRefOrGetter<string>,
  defaultValue: MaybeRefOrGetter<TValue>,
  decode: FlagObjectDecoder<TValue>,
): ComputedRef<TValue> {
  const { client, revision } = resolveFlags();
  return computed(() => {
    void revision.value;
    return client.value.getObject(toValue(key), toValue(defaultValue), decode);
  });
}
