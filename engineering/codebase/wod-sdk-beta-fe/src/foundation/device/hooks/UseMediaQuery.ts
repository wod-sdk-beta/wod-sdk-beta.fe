import { onScopeDispose, shallowRef, toValue, watch, type MaybeRefOrGetter, type ShallowRef } from 'vue';

import { onClientReady } from '../../dom';

/** Subscribes to one media query and reports its initial browser value. */
export function subscribeMediaQuery(query: string, onChange: (matches: boolean) => void): () => void {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return () => undefined;
  const list = window.matchMedia(query);
  const listener = (event: MediaQueryListEvent): void => onChange(event.matches);
  list.addEventListener('change', listener);
  onChange(list.matches);
  return () => list.removeEventListener('change', listener);
}

/** Tunes how a media-query hook starts before the browser can answer. */
export interface MediaQueryOptions {
  /**
   * The answer on the server and in the first client render, before mount reads the browser's; defaults to `false`.
   * Pass the value the server renders for your audience (`true` for a desktop-first layout) so hydration matches.
   */
  readonly initialValue?: boolean;
}

/**
 * Reactively follow a CSS media query. Pass a query string like
 * `'(min-width: 768px)'` or `'(prefers-reduced-motion: reduce)'`, or a ref /
 * getter when the query itself changes.
 *
 * SSR-safe: the ref holds `options.initialValue` (default `false`) on the server and through the first client render,
 * so a server-rendered tree that branches on it hydrates cleanly; mount then reads the browser's answer and follows
 * changes until its scope is disposed. Every device hook built on it follows the same rule.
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
  // A changed query is a new subscription; `subscribe` drops the old listener first.
  watch(() => toValue(query), subscribe);
  onScopeDispose(() => {
    mounted = false;
    unsubscribe();
  });

  return matches;
}
