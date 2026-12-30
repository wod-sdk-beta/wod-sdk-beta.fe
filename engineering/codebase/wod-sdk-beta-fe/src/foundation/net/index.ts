// Long-lived connections (SSE, WebSocket, polling, liveness); request/response stays in `foundation/http`.

export { ConnectionState, EventSourceReadyState, SocketReadyState } from './ConnectionState';

export {
  DefaultReconnectPolicy,
  createReconnectScheduler,
  type ReconnectScheduler,
  type ReconnectSchedulerOptions,
} from './Reconnect';

export {
  createEventStream,
  ReconnectOwner,
  type EventStream,
  type EventStreamErrorContext,
  type EventStreamHandlers,
  type EventStreamOptions,
  type EventStreamPayloads,
  type EventStreamSource,
  type EventStreamSourceFactory,
} from './CreateEventStream';

export { useEventStream, type EventStreamHandle } from './hooks/UseEventStream';

export {
  createSocketClient,
  type SocketClient,
  type SocketClientOptions,
  type SocketConnection,
  type SocketFactory,
  type SocketHeartbeatOptions,
} from './CreateSocketClient';

export { useSocket, type SocketHandle } from './hooks/UseSocket';

export { PollerState, createPoller, type PollFn, type Poller, type PollerOptions } from './CreatePoller';

export { usePolling, type PollingHandle } from './hooks/UsePolling';

export {
  useRunningVersion,
  type RunningVersionHandle,
  type RunningVersionOptions,
  type RunningVersionSource,
} from './hooks/UseRunningVersion';

export { readOnlineStatus, subscribeOnline } from '../device/OnlineStatus';
export { waitForOnline, type WaitForOnlineOptions } from './Liveness';
