# onClientReady

`onClientReady(fn)` runs `fn` once the client can touch the browser, from wherever a browser hook starts.

- Inside a component it is `onMounted(fn)`: `fn` waits for mount, so a server-rendered tree hydrates against the same
  first render.
- Outside a component, in an `effectScope`, a Pinia setup store or a plain module, it calls `fn()` at once, on the
  client. `onMounted` never fires there, so a hook built on it alone never started.
- On the server it never runs.

It starts work; it does not release it. A hook that starts something registers `onScopeDispose` for it (guarded by
`getCurrentScope()` when it can be called with no scope).

Every browser hook starts through it: `useMediaQuery`, `useBreakpoint`, `useOnlineStatus`, `usePermissionState`,
`useDeviceClass`, `usePolling`, `useSocket`, `useEventStream`, `useSyncChannel`, `useLeaderElection`, `useLoadMore` and
the visit-invitation clock.

Regression coverage: [OnClientReady.dom.test.ts](../../../tests/unit/foundation/dom/OnClientReady.dom.test.ts).
