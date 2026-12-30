import { onScopeDispose, shallowRef, toValue, watch, type MaybeRefOrGetter, type ShallowRef } from 'vue';

import { onClientReady } from '../../dom';
import { ConnectionState } from '../ConnectionState';
import { createHubClient, type HubClient, type HubClientOptions } from './CreateHubClient';

/** Defines the live view a scope gets over its hub. */
export interface HubHandle {
  /** The current connection state, updating on every transition. */
  readonly state: Readonly<ShallowRef<ConnectionState>>;

  /** Closes the hub early and for good. Disposing the scope closes it too. */
  readonly close: () => void;
}

/** Keeps one SignalR hub open for the scope once the client is ready, re-opening when `url` changes. */
export function useHubClient(
  url: MaybeRefOrGetter<string | null>,
  options: MaybeRefOrGetter<HubClientOptions> = {},
): HubHandle {
  const state = shallowRef<ConnectionState>(
    toValue(url) === null ? ConnectionState.Closed : ConnectionState.Connecting,
  );
  let client: HubClient | null = null;

  function teardown(): void {
    client?.close();
    client = null;
  }

  function open(): void {
    teardown();

    const endpoint = toValue(url);
    if (endpoint === null) {
      state.value = ConnectionState.Closed;
      return;
    }

    const current = toValue(options);
    const next = createHubClient(endpoint, {
      ...current,
      handlers: Object.fromEntries(
        Object.keys(current.handlers ?? {}).map((name) => [
          name,
          (...args: Array<never>) => toValue(options).handlers?.[name]?.(...args),
        ]),
      ),
      onStateChange: (value) => {
        state.value = value;
        toValue(options).onStateChange?.(value);
      },
      onError: (error) => toValue(options).onError?.(error),
    });

    client = next;
    state.value = next.state;
  }

  onClientReady(open);
  // Non-immediate on purpose: an immediate watcher would open a connection during a server render.
  watch(() => toValue(url), open);
  onScopeDispose(teardown);

  return { state, close: () => client?.close() };
}
