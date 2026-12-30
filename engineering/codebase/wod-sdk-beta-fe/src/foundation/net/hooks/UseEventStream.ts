// Keeps one server-sent events stream for the scope, opened once the client is ready.

import { onScopeDispose, shallowRef, toValue, watch, type MaybeRefOrGetter, type ShallowRef } from 'vue';

import { onClientReady } from '../../dom';
import { ConnectionState } from '../ConnectionState';
import {
  createEventStream,
  type EventStream,
  type EventStreamOptions,
  type EventStreamPayloads,
} from '../CreateEventStream';

/** The live view a scope gets over its stream. */
export interface EventStreamHandle {
  /** The current connection state, updating on every transition. */
  readonly readyState: Readonly<ShallowRef<ConnectionState>>;

  /** Whether `EventSource` exists in this runtime; `false` under SSR and in a locked-down browser. */
  readonly isSupported: Readonly<ShallowRef<boolean>>;

  /** Closes the stream early. The scope-disposal cleanup calls it anyway. */
  readonly close: () => void;
}

/**
 * Opens a server-sent events stream for the scope's lifetime, re-opening when `url` changes.
 * @typeParam TEvents - Maps each event name to its payload.
 * @param url - The endpoint, or `null` to stay disconnected.
 * @param options - Read once per open; handlers are read per event.
 * @returns The connection state, support flag and `close`.
 */
export function useEventStream<TEvents extends EventStreamPayloads = EventStreamPayloads>(
  url: MaybeRefOrGetter<string | null>,
  options: MaybeRefOrGetter<EventStreamOptions<TEvents>> = {},
): EventStreamHandle {
  const readyState = shallowRef<ConnectionState>(
    toValue(url) === null ? ConnectionState.Closed : ConnectionState.Connecting,
  );
  const isSupported = shallowRef(true);

  let stream: EventStream | null = null;

  function teardown(): void {
    stream?.close();
    stream = null;
  }

  function open(): void {
    teardown();

    const endpoint = toValue(url);
    if (endpoint === null) {
      readyState.value = ConnectionState.Closed;
      return;
    }

    const current = toValue(options);
    const next = createEventStream<TEvents>(endpoint, {
      ...current,
      // Callbacks are read with `toValue` at call time, so the watcher depends on `url` alone.
      onStateChange: (state) => {
        readyState.value = state;
        toValue(options).onStateChange?.(state);
      },
      onOpen: () => toValue(options).onOpen?.(),
      onError: (error, context) => toValue(options).onError?.(error, context),
      onMessage: (data, event) => toValue(options).onMessage?.(data, event),
    });

    stream = next;
    isSupported.value = next.isSupported;
    readyState.value = next.readyState;
  }

  onClientReady(open);
  // Non-immediate on purpose: an immediate watcher runs on the server, where `EventSource` is absent.
  watch(() => toValue(url), open);
  onScopeDispose(teardown);

  const close = (): void => {
    stream?.close();
  };

  return { readyState, isSupported, close };
}
