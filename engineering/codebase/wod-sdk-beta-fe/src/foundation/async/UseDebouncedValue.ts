import { onScopeDispose, shallowRef, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue';

import { MaxTimerMs } from './Sleep';

/** Mirrors `source` once it stops changing for `ms`, taking the first value at once. */
export function useDebouncedValue<T>(source: MaybeRefOrGetter<T>, ms: MaybeRefOrGetter<number>): Readonly<Ref<T>> {
  const settled = shallowRef(toValue(source));
  let timer: ReturnType<typeof setTimeout> | undefined;
  watch(
    () => toValue(source),
    (value) => {
      clearTimeout(timer);
      timer = setTimeout(
        () => {
          settled.value = value;
        },
        Math.min(toValue(ms), MaxTimerMs),
      );
    },
  );
  onScopeDispose(() => clearTimeout(timer));
  return settled;
}
