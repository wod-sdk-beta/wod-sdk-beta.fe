// storage — foundation seam. The generic, domain-agnostic client-side persistence contract
// (`StorageBroker`) plus its three implementations: `localStorageStorageBroker` (production, SSR-safe),
// `sessionStorageStorageBroker` (the same over the tab-scoped `sessionStorage`) and `memoryStorageBroker` (isolated
// in-memory double). The persistence hooks in this capability
// (`usePersistentState`, `useRecentItems`) read and write through this seam. v2 adds `namespacedBroker` (key
// prefixing / isolation) over any broker. `createPersistentRef` is the app-wide counterpart of
// `usePersistentState`: one decoded ref, created at module scope and shared by every reader.

export {
  type StorageBroker,
  localStorageStorageBroker,
  memoryStorageBroker,
  sessionStorageStorageBroker,
} from './StorageBroker';

export { namespacedBroker } from './NamespacedBroker';

export { type PersistentDecoder, decodeStored } from './DecodeStored';

export { type PersistentRefOptions, createPersistentRef } from './PersistentRef';

export * from './hooks/UseAutosave';
export * from './hooks/UsePersistentState';
export * from './hooks/UseRecentItems';
