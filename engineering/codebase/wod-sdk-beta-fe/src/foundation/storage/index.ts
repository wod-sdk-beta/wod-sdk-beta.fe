// The client-side persistence seam: brokers, `usePersistentState`, `useRecentItems` and shared refs.

export {
  type StorageBroker,
  localStorageBroker,
  memoryBroker,
  sessionStorageBroker,
  textStorageBroker,
} from './StorageBroker';

export { namespacedBroker } from './NamespacedBroker';

export { type PersistentDecoder, decodeStored } from './DecodeStored';

export { type PersistentRefOptions, createPersistentRef } from './PersistentRef';

export * from './hooks/UseAutosave';
export * from './hooks/UsePersistentState';
export * from './hooks/UseRecentItems';
