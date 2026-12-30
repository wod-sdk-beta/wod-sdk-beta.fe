import {
  getCurrentScope,
  onScopeDispose,
  shallowRef,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type ShallowRef,
} from 'vue';

import { onClientReady } from '../../dom';

/** @internal Subscribes to one media query and reports its current value at once. */
export function subscribeMediaQuery(query: string, onChange: (matches: boolean) => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => undefined;
  const list = window.matchMedia(query);
  const listener = (event: MediaQueryListEvent): void => onChange(event.matches);
  list.addEventListener('change', listener);
  onChange(list.matches);
  return () => list.removeEventListener('change', listener);
}

/** Defines how a media-query hook starts before the browser can answer. */
export interface MediaQueryOptions {
  /** The answer on the server and the first render; defaults to false. */
  readonly initialValue?: boolean;
}

/**
 * Follows a CSS media query until the scope is disposed.
 *
 * @param query The query, such as `'(min-width: 768px)'`.
 * @param options The answer to hold before mount, so a server-rendered tree hydrates.
 */
export function useMediaQuery(
  query: MaybeRefOrGetter<string>,
  options?: MediaQueryOptions,
): Readonly<ShallowRef<boolean>> {
  const matches = shallowRef(options?.initialValue ?? false);

  let mounted = false;
  let dispose: (() => void) | undefined;
  function unsubscribe(): void {
    dispose?.();
    dispose = undefined;
  }
  function subscribe(): void {
    unsubscribe();
    if (!mounted) return;
    dispose = subscribeMediaQuery(toValue(query), (value) => {
      matches.value = value;
    });
  }
  onClientReady(() => {
    mounted = true;
    subscribe();
  });
  watch(() => toValue(query), subscribe);
  if (getCurrentScope()) {
    onScopeDispose(() => {
      mounted = false;
      unsubscribe();
    });
  }

  return matches;
}
