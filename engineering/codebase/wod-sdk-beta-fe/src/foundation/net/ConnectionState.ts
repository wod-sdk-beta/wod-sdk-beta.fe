// The connection states of the long-lived transports, and the wire ready-state numbers, safe under SSR.

/** Defines a long-lived connection's state, the same for SSE, WebSocket and polling. */
export const ConnectionState = {
  /** Refers to a first connection attempt in flight — nothing has been established yet. */
  Connecting: 'connecting',
  /** Refers to an established connection that is passing traffic. */
  Open: 'open',
  /** Refers to a dropped connection with a retry pending or in flight — what the wire ready-state cannot express. */
  Reconnecting: 'reconnecting',
  /** Refers to a connection down for good — closed by the caller, unsupported, or out of retries. */
  Closed: 'closed',
} as const;

export type ConnectionState = (typeof ConnectionState)[keyof typeof ConnectionState];

/** The `EventSource.readyState` values; `Closed` means the browser stopped reconnecting. */
export const EventSourceReadyState = {
  /** Refers to the connection being established — including the browser's OWN automatic reconnection. */
  Connecting: 0,
  /** Refers to an open, streaming connection. */
  Open: 1,
  /** Refers to a connection the browser will not retry: a fatal error, or an explicit `close()`. */
  Closed: 2,
} as const;

/** The `WebSocket.readyState` values, where `Closing` takes 2. */
export const SocketReadyState = {
  /** Refers to a handshake in progress; `send()` throws here, which is why this slice queues instead. */
  Connecting: 0,
  /** Refers to an open socket ready for frames. */
  Open: 1,
  /** Refers to a close handshake in progress; frames sent now are discarded. */
  Closing: 2,
  /** Refers to a closed or failed socket. */
  Closed: 3,
} as const;
