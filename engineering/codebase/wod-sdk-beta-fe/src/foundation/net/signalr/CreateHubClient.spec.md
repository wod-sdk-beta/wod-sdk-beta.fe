# createHubClient and useHubClient

A SignalR hub kept open: a failed start and a lost connection are both tried again.

Source: [CreateHubClient.ts](CreateHubClient.ts) · [UseHubClient.ts](UseHubClient.ts).

Public import: `import { createHubClient, useHubClient } from '@wod-sdk-beta/fe/foundation/net/signalr';`. The entry
needs the optional peer `@microsoft/signalr`; `foundation/net` does not.

## createHubClient

- Opens at the call and returns `{ state, close }`. `state` is a `ConnectionState`; `open` is the moment to read what
  was missed, since a message sent while the hub was not `open` is lost.
- A refused start and a lost connection are retried on `createReconnectScheduler` (`DefaultReconnectPolicy`, or
  `retry`; `false` never reconnects). `reconnecting` covers the wait too.
- The waits start over only once a connection held for `steadyMs` (a minute by default), not at each open: a hub that
  drops at once keeps waiting longer.
- `handlers` hear the hub's messages by name. A throwing handler or listener is reported through `onError` and stops
  nothing.
- `connection(signalR)` returns the `IHttpConnectionOptions`: transport, headers, credentials, an access token.
- `close()` is final: nothing is handed on afterwards, and it is safe to call twice.
- The library is imported with the first connection and logs nothing of its own.

## useHubClient

- Opens once the client is ready, never on a server render; closes with the scope.
- `url` may be a ref or a getter: a change closes the old hub and opens the new one, `null` keeps it closed.
- Handlers are read again at each message; the other options once per open.

## Not here

- `invoke`: the client only listens.

## Verification

- Focused tests: [CreateHubClient.test.ts](../../../../tests/unit/foundation/net/CreateHubClient.test.ts),
  [UseHubClient.dom.test.ts](../../../../tests/unit/foundation/net/UseHubClient.dom.test.ts).

## Notes on `CreateHubClient.ts`

Opens a SignalR hub at once and keeps it open: a failed start and a lost connection are both tried again, on the
waits of `createReconnectScheduler`. The library loads with the first connection.
```ts
const hub = createHubClient('/hubs/runs', { handlers: { runFinished: (id: string) => reload(id) } });
```

## Notes on `UseHubClient.ts`

Keeps one SignalR hub open for the lifetime of the scope: opened once the client is ready, so never on a server
render, closed with the scope and opened again when `url` changes. A `null` URL holds the connection back.

The other options are read once, at each open; a handler is read again at each message, so a getter keeps it live.
A handler name added later waits for the next open.
```ts
const { state } = useHubClient(() => (session.isSignedIn ? '/hubs/runs' : null), {
  handlers: { runFinished: reload },
});
```
