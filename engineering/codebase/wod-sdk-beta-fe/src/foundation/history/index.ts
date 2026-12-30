// Headless undo and redo in two flavors, by actions or by snapshots, with opt-in shortcuts.

// Shared vocabulary — options, the change/failure contracts, and the two structural surfaces both flavors satisfy
export {
  DefaultCoalesceMs,
  HistoryPhase,
  type HistoryErrorHandler,
  type HistoryListener,
  type HistoryOptions,
  type HistoryStore,
  type UndoRedoTarget,
} from './HistoryCore';

// Command flavor — a history of reversible work
export { createUndoHistory, type UndoableAction, type UndoHistory } from './UndoHistory';

// Snapshot flavor — a history of states
export { createSnapshotHistory, type SnapshotHistory, type SnapshotRecordOptions } from './SnapshotHistory';

// Vue — ownership and reactivity
export {
  useHistoryVersion,
  useUndoableState,
  useUndoHistory,
  type UndoHistoryControls,
  type UndoableState,
  type UndoableStateSetter,
} from './hooks/UseUndoHistory';

// Vue — the opt-in ⌘Z / ⌘⇧Z / ⌘Y binding
export { useUndoShortcuts, type UndoShortcutOptions } from './hooks/UseUndoShortcuts';
