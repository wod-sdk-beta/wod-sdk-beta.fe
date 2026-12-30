// Typed cross-tab messaging and leader election that never throws and is no trust boundary.

export type { ResolvedSyncTransport, SyncChannel, SyncChannelOptions, SyncEnvelope, SyncListener } from './SyncChannel';

export { SyncTransport } from './SyncChannel';

export { createSyncChannel } from './CreateSyncChannel';

export { memorySyncHub, type MemorySyncHub } from './MemorySyncHub';

export {
  createLeaderElection,
  type LeaderElection,
  type LeaderElectionOptions,
  LeaderRole,
  LeaderSignalKind,
  type LeaderSignal,
} from './LeaderElection';

export { useSyncChannel } from './hooks/UseSyncChannel';

export { useLeaderElection, type LeaderElectionState } from './hooks/UseLeaderElection';
