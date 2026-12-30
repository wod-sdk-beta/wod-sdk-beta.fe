// The ambient command registry a screen deep in the tree contributes to.

import {
  computed,
  inject,
  provide,
  shallowRef,
  toValue,
  watch,
  type ComputedRef,
  type InjectionKey,
  type MaybeRefOrGetter,
} from 'vue';

import { createListenerSet } from '../../state/ListenerSet';
import { isCommandAvailable, type Command } from '../Command';
import { createCommandRegistry, type CommandErrorHandler, type CommandRegistry } from '../CommandRegistry';
import { useCommandRegistryVersion } from '../hooks/UseCommandRegistry';

/** The injection key — React's `createContext(undefined)` becomes a key plus an explicit throw at the read site. */
export const CommandsKey: InjectionKey<CommandRegistry> = Symbol('wod.commands');

const activeRegistries = new WeakMap<CommandRegistry, ComputedRef<CommandRegistry>>();

/**
 * Provides a registry to the subtree, for `CommandsProvider` or a component owning one.
 * @param registry - A registry to share; one is created when omitted.
 * @param onError - Hears a failing command, read live; ignored when `registry` is given.
 * @returns The provided registry.
 */
export function provideCommands(
  registry?: MaybeRefOrGetter<CommandRegistry | undefined>,
  onError?: MaybeRefOrGetter<CommandErrorHandler | undefined>,
): CommandRegistry {
  // Read live so a fresh `onError` closure is picked up without rebuilding the registry.
  const owned = createCommandRegistry({
    onError: (error, command) => toValue(onError)?.(error, command),
  });
  const active = computed(() => toValue(registry) ?? owned);
  const revision = shallowRef(0);
  const listeners = createListenerSet();
  const notify = (): void => {
    revision.value += 1;
    listeners.emit();
  };
  watch(
    active,
    (current, _previous, cleanup) => {
      cleanup(current.subscribe(notify));
      notify();
    },
    { immediate: true, flush: 'sync' },
  );
  const facade: CommandRegistry = {
    register: (command) => active.value.register(command),
    registerAll: (commands) => active.value.registerAll(commands),
    unregister: (id) => active.value.unregister(id),
    get: (id) => active.value.get(id),
    list: () => active.value.list(),
    available: () => active.value.available(),
    run: (id, context) => active.value.run(id, context),
    version: () => revision.value,
    subscribe: listeners.add,
  };
  activeRegistries.set(facade, active);
  provide(CommandsKey, facade);
  return facade;
}

/** Reads the ambient registry. Throws when no {@link CommandsKey} provider is mounted. */
export function useCommands(): CommandRegistry {
  const registry = inject(CommandsKey, undefined);
  if (registry === undefined) {
    throw new Error('useCommands must be used inside a <CommandsProvider>');
  }
  return registry;
}

/** Reads one command from the ambient registry by id, `undefined` while no command owns it. */
export function useCommand(id: MaybeRefOrGetter<string>): ComputedRef<Command | undefined> {
  const registry = useCommands();
  const version = useCommandRegistryVersion(registry);
  // `get` returns a stable object between mutations, so `version` says when to read again.
  return computed(() => {
    void version.value;
    return registry.get(toValue(id));
  });
}

/** The registration key: the searchable text and `isEnabled`; `run`, `when` and `icon` stay live instead. */
function metadataSignature(command: Command): string {
  return JSON.stringify([
    command.id,
    command.title,
    command.description ?? '',
    command.group ?? '',
    command.keywords ?? [],
    command.shortcut ?? '',
    command.isEnabled !== false,
  ]);
}

/** Calls `run` and `when` on the caller's latest value, with metadata from the registered snapshot. */
function bindToLatest(command: Command, latest: MaybeRefOrGetter<ReadonlyArray<Command>>): Command {
  const id = command.id;
  const resolve = (): Command | undefined => toValue(latest).find((candidate) => candidate.id === id);
  return {
    ...command,
    get icon() {
      return resolve()?.icon;
    },
    when: () => {
      const current = resolve();
      // Gone from the caller's array but not yet unregistered (mid-cleanup) → treat as unavailable.
      return current !== undefined && isCommandAvailable(current);
    },
    run: (context) => resolve()?.run(context),
  };
}

/**
 * Registers commands for the scope's lifetime; an inline array is fine, and `run` stays current.
 * @remarks Targets `registry` when given, else the ambient one, which must exist.
 */
export function useRegisterCommands(
  commands: MaybeRefOrGetter<ReadonlyArray<Command>>,
  registry?: CommandRegistry,
): void {
  const target = registry ?? inject(CommandsKey, undefined);
  if (target === undefined) {
    throw new Error('useRegisterCommands must be used inside a <CommandsProvider>, or given an explicit registry');
  }

  // The content-stable key standing in for the array: a rebuilt array would otherwise re-register every command.
  const signature = computed(() => toValue(commands).map(metadataSignature).join(''));

  watch(
    [signature, () => activeRegistries.get(target)?.value ?? target],
    (_next, _previous, onCleanup) => {
      const dispose = target.registerAll(toValue(commands).map((command) => bindToLatest(command, commands)));
      onCleanup(dispose);
    },
    { immediate: true },
  );
}
