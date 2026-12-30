// Headless commands: the contract, registry, ranked search, Vue bindings and chord shortcuts.

// Contract — the vocabulary every other file in the slice speaks
export { isCommandAvailable, type Command, type CommandContext } from './Command';

// Registry — the headless store
export {
  createCommandRegistry,
  type CommandErrorHandler,
  type CommandRegistry,
  type CommandRegistryListener,
  type CommandRegistryOptions,
} from './CommandRegistry';

// Search — pure, ranked filtering for a palette's input
export { NoMatch, rankCommand, searchCommands } from './SearchCommands';

// Display — the `⌘K` / `Ctrl+K` label for a command's chord
export { commandShortcutLabel } from './CommandShortcut';

// Vue — registry subscription primitives (explicit registry)
export { useAvailableCommands, useCommandList, useCommandRegistryVersion } from './hooks/UseCommandRegistry';

// Vue — shortcut binding
export { useCommandShortcuts, type CommandShortcutOptions } from './hooks/UseCommandShortcuts';

// The ambient-registry provider and its composables.
export {
  CommandsKey,
  provideCommands,
  useCommand,
  useCommands,
  useRegisterCommands,
} from './providers/CommandsContext';

export { default as CommandsProvider, type CommandsProviderProps } from './providers/CommandsProvider.vue';

export { CommandRunFailureCode } from './CommandRunFailureCode';
export type { CommandRunFailure } from './models/CommandRunFailure';
export type { CommandRunResult } from './models/CommandRunResult';
