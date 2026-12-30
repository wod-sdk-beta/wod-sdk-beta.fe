// Keeps one JSON WebSocket for the scope, opened once the client is ready.

import { onScopeDispose, shallowRef, toValue, watch, type MaybeRefOrGetter, type ShallowRef } from 'vue';

import { onClientReady } from '../../dom';
import { ConnectionState } from '../ConnectionState';
import { createSocketClient, type SocketClient, type SocketClientOptions } from '../CreateSocketClient';

/** The live view a scope gets over its socket. */
export interface SocketHandle<TOut> {
  /** The current connection state, updating on every transition. */
  readonly readyState: Readonly<ShallowRef<ConnectionState>>;

  /** Whether `WebSocket` exists in this runtime; `false` under SSR. */
  readonly isSupported: Readonly<ShallowRef<boolean>>;

  /**
   * Sends a message, queueing it while the socket is still connecting.
   *
   * @returns `true` when the frame went out immediately, `false` when queued, dropped, or disposed.
   */
  readonly send: (message: TOut) => boolean;

  /** Closes the socket early and suppresses reconnection. The scope-disposal cleanup calls it anyway. */
  readonly close: () => void;
}

/**
 * Opens a JSON WebSocket for the scope's lifetime, re-opening when `url` changes.
 * @remarks `send` is safe before the socket connects and does nothing after disposal.
 * @typeParam TIn - The decoded inbound message.
 * @typeParam TOut - The outbound message.
 * @param url - The endpoint, or `null` to stay disconnected.
 * @param options - Read once per open; handlers are read per message.
 * @returns The connection state, support flag, `send` and `close`.
 */
export function useSocket<TIn = unknown, TOut = unknown>(
  url: MaybeRefOrGetter<string | null>,
  options: MaybeRefOrGetter<SocketClientOptions<TIn, TOut>> = {},
): SocketHandle<TOut> {
  const readyState = shallowRef<ConnectionState>(
    toValue(url) === null ? ConnectionState.Closed : ConnectionState.Connecting,
  );
  const isSupported = shallowRef(true);

  let client: SocketClient<TOut> | null = null;

  function teardown(): void {
    client?.close();
    client = null;
  }

  function open(): void {
    teardown();

    const endpoint = toValue(url);
    if (endpoint === null) {
      readyState.value = ConnectionState.Closed;
      return;
    }

    const current = toValue(options);
    const next = createSocketClient<TIn, TOut>(endpoint, {
      ...current,
      // Callbacks are read with `toValue` at call time, so the watcher depends on `url` alone.
      onStateChange: (state) => {
        readyState.value = state;
        toValue(options).onStateChange?.(state);
      },
      onOpen: () => toValue(options).onOpen?.(),
      onClose: (event) => toValue(options).onClose?.(event),
      onError: (error) => toValue(options).onError?.(error),
      onMessage: (message, event) => toValue(options).onMessage?.(message, event),
    });

    client = next;
    isSupported.value = next.isSupported;
    readyState.value = next.readyState;
  }

  onClientReady(open);
  // Non-immediate on purpose: an immediate watcher runs on the server, where `WebSocket` is absent.
  watch(() => toValue(url), open);
  onScopeDispose(teardown);

  const send = (message: TOut): boolean => client?.send(message) ?? false;

  const close = (): void => {
    client?.close();
  };

  return { readyState, isSupported, send, close };
}
