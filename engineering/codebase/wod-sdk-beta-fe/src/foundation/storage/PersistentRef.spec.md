# Persistent refs

Source: [PersistentRef.ts](PersistentRef.ts).

Public import: `import { createPersistentRef } from '@wod-sdk-beta/fe/foundation/storage';`.

## Contract

- `createPersistentRef(key, initial, { decode?, broker?, syncTabs? })` returns one `Ref<T>` mirrored into the broker
  under `key`; create it once at module scope and share it, unlike the per-component `usePersistentState`.
- It reads the broker when created. A miss, a stored `null`, a value `decode` answers `undefined` for, or a `decode`
  that throws yields `initial`; without `decode` the stored JSON is trusted as `T`.
- `decode(stored: unknown): T | undefined` validates what storage holds and may normalise it (filter, cap); `null` is a
  value it may return.
- Assigning a value that differs (`Object.is`) writes it through at once; an equal assignment and every read write
  nothing. A failed write keeps the value for the visit.
- The ref is shallow: replace an array or object to persist it.
- Over a broker with `subscribe` (`localStorageBroker`, also through `namespacedBroker`) and `syncTabs` on (the
  default), a write under `key` in another tab is decoded and adopted, and removal or `localStorage.clear()` returns it
  to `initial`; session storage and other keys are ignored. Adoption never writes back. A broker without `subscribe`
  (`sessionStorageBroker`, `memoryBroker`) syncs nothing: each tab holds its own value.
- `usePersistentState(key, initial, { broker?, decode? })` follows the same rules per component: it hydrates through
  `onClientReady` (on mount in a component, at once in an `effectScope`), reads a value `decode` rejects as `initial`,
  and follows a key swap by re-subscribing. Both share `decodeStored`.
- Created inside an effect scope, its `storage` listener detaches when the scope stops; at module scope it lives with
  the page.
- The broker's JSON contract applies: a raw string an app stored before the move is not JSON and reads as `initial`.
  Re-encode such values once before the ref is created.

```ts
const sidebarCollapsed = createPersistentRef('app.sidebar-collapsed', false, {
  decode: (stored) => (typeof stored === 'boolean' ? stored : undefined),
});
export const useSidebarCollapsed = (): Ref<boolean> => sidebarCollapsed;
```

## Verification

[PersistentRef.test.ts](../../../tests/unit/foundation/storage/PersistentRef.test.ts) covers reads, decoding,
write-through, shared readers and the SSR fallback over a memory broker;
[PersistentRef.dom.test.ts](../../../tests/unit/foundation/storage/PersistentRef.dom.test.ts) covers `localStorage`
and tab sync;
[BrokerSubscribe.dom.test.ts](../../../tests/unit/foundation/storage/BrokerSubscribe.dom.test.ts) covers
`StorageBroker.subscribe`, its namespaced forwarding, and `usePersistentState` sync and `decode`.

## Notes on `NamespacedBroker.ts`

A `StorageBroker` decorator that prefixes every key with a namespace. Wrapping a shared broker (one
`localStorage`) in a namespace keeps unrelated features — or two tenants in the same app — from colliding on
a bare key like `"draft"`, without any hook change: the persistence hooks still see a plain `StorageBroker`.
Composes with any broker (production, memory, or another namespace) since it only rewrites keys.

## Notes on `PersistentRef.ts`

A persisted ref shared by every reader. `usePersistentState` gives each component its own copy hydrated on mount;
an app-wide view choice — a sidebar fold, a filter switch, the last page opened — needs one value that every
component reads and any of them writes. `createPersistentRef` builds it once, at module scope, over the broker,
and decodes what storage holds before adopting it: a value written by older code, another app or a hand edit is
rejected to `initial`, never trusted as `T`.

## Notes on `StorageBroker.ts`

Generic, domain-agnostic client-side persistence seam. A `StorageBroker` is the sole surface the
persistence hooks touch, so a component tree can swap `localStorage` for an in-memory map (tests) or a
no-op (SSR) without any hook change. JSON is the wire format, a bare string for `textStorageBroker`; every method
is failure-tolerant — a quota, serialization, or parse error degrades to a miss, never a throw.

## Notes on `UseAutosave.ts`

Watches edits deeply and serializes saves, retaining only the latest pending value behind an active write.
A new edit immediately supersedes the old completion status, even while its debounce is still pending.
The sink receives the latest value when its turn starts. For mutable drafts, a sink that needs an immutable
payload must snapshot before its first await; autosave does not impose a cloning policy on domain values.

A void sink acknowledges completion by returning normally, preserving synchronous storage adapters.
A Result sink acknowledges success explicitly or supplies an AppError. Neither means durable persistence
beyond the sink's own contract. Thrown/rejected exceptions remain the original error in the handle/onError;
they are not converted into an expected Result failure. Error-observer failures are reported diagnostically.

The initial value is not saved. Disable/cancel discard queued writes and invalidate late completion state.
Disposal cancels scheduling and starts no new writes; the rejection of an already-started sink is observed
without updating disposed state or invoking onError. Flush readies queued work but does not await durability;
disposal still cancels a write queued behind an active sink.

## Notes on `index.ts`

storage — foundation seam. The generic, domain-agnostic client-side persistence contract
(`StorageBroker`) plus its four implementations: `localStorageBroker` (production, SSR-safe),
`sessionStorageBroker` (the same over the tab-scoped `sessionStorage`), `textStorageBroker` (`localStorage` with
no JSON) and `memoryBroker` (isolated in-memory double). The persistence hooks in this capability
(`usePersistentState`, `useRecentItems`) read and write through this seam. v2 adds `namespacedBroker` (key
prefixing / isolation) over any broker. `createPersistentRef` is the app-wide counterpart of
`usePersistentState`: one decoded ref, created at module scope and shared by every reader.
