import { computed, toValue, watchPostEffect, type MaybeRefOrGetter } from 'vue';

/** What a listener attaches to. */
type Target = Window | Document | HTMLElement | null | undefined;

/**
 * Adds an event listener and removes it with the scope; every argument but `handler` may be reactive.
 *
 * @param handler Read once at setup; wrap a prop to keep it live.
 * @param target The document by default, read lazily so a server never touches it.
 */
export function useEventListener<K extends string>(
  event: MaybeRefOrGetter<K>,
  handler: (event: Event) => void,
  target: MaybeRefOrGetter<Target> = () => (typeof document === 'undefined' ? null : document),
  options?: MaybeRefOrGetter<boolean | AddEventListenerOptions | undefined>,
): void {
  // All by value: adding again moves a listener behind the others and arms a spent `once` one.
  const element = computed(() => toValue(target));
  const type = computed(() => toValue(event));
  const settings = computed<AddEventListenerOptions>((previous) => {
    const next = toValue(options);
    const { capture = false, passive, once, signal } = typeof next === 'boolean' ? { capture: next } : (next ?? {});
    const isSame =
      previous?.capture === capture &&
      previous.passive === passive &&
      previous.once === once &&
      previous.signal === signal;
    return isSame ? previous : { capture, passive, once, signal };
  });

  watchPostEffect((onCleanup) => {
    const node = element.value;
    if (!node) return;
    // Removal must use the capture flag of the attach.
    const listenerOptions = settings.value;
    const name = type.value;
    const listener = (e: Event): void => handler(e);
    node.addEventListener(name, listener, listenerOptions);
    onCleanup(() => node.removeEventListener(name, listener, listenerOptions.capture));
  });
}
