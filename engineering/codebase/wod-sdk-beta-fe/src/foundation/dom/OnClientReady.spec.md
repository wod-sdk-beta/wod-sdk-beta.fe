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
`useDeviceClass`, `usePolling`, `useSocket`, `useEventStream`, `useSyncChannel`, `useLeaderElection`, `useLoadMore`, the
visit-invitation clock, `usePersistentState`, `useHistoryVersion`, `useUploadQueueVersion`, `useCommandRegistryVersion`
(so every composable built on the three version hooks), `useWatchPosition`, `useFullscreen`, `useWakeLock`,
`useOrientation` and `provideGoogleIdentity`. `provideGoogleIdentity` and `provideDeviceTargets` call `provide`, which
warns outside a component; the client work still starts.

These stay on `onMounted`, because each reads or observes an element the component renders, and a bare scope has none:

| Module | Why |
| --- | --- |
| `animation/UseFlip.ts` | `snapshotAndPlay` measures the `target` template ref, which is `null` until the component mounts |
| `animation/animatedLayout/AnimatedLayout.ts` | a component: measures its own `container` ref after the patch, paired with `onUpdated` |
| `primitives/swapTransition/SwapTransition.ts` | a component: sizes and observes its `content` ref with a `ResizeObserver` |
| `primitives/presence/Presence.ts` | a component: opens the enter once the child's node is mounted |

Regression coverage: [OnClientReady.dom.test.ts](../../../tests/unit/foundation/dom/OnClientReady.dom.test.ts) (the
seam and the ten P7 hooks, each started and released in an `effectScope` with no component),
[OnClientReadyHooks.dom.test.ts](../../../tests/unit/foundation/dom/OnClientReadyHooks.dom.test.ts) (the nine hooks
converted after them) and [OnClientReady.ssr.test.ts](../../../tests/unit/foundation/dom/OnClientReady.ssr.test.ts)
(nothing runs and nothing throws without `window`).
