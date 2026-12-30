// Vue subscriptions over a command registry, keyed on its version.

import { computed, type ComputedRef, type ShallowRef } from 'vue';

import { useStoreVersion } from '../../state/hooks/UseStoreVersion';

import type { Command } from '../Command';
import type { CommandRegistry } from '../CommandRegistry';

/** Tracks a registry's version, for deriving a custom projection. */
export function useCommandRegistryVersion(registry: CommandRegistry): Readonly<ShallowRef<number>> {
  return useStoreVersion(registry);
}

/** Every registered command in insertion order, updating the caller whenever the registry mutates. */
export function useCommandList(registry: CommandRegistry): ComputedRef<ReadonlyArray<Command>> {
  const version = useCommandRegistryVersion(registry);
  // `version` is the mutation cursor that invalidates the list — touched, then discarded.
  return computed(() => {
    void version.value;
    return registry.list();
  });
}

/**
 * Lists the available commands, re-evaluated on each registry mutation.
 * @remarks A `when` reading other state does not re-run on its own.
 */
export function useAvailableCommands(registry: CommandRegistry): ComputedRef<ReadonlyArray<Command>> {
  const version = useCommandRegistryVersion(registry);
  return computed(() => {
    void version.value;
    return registry.available();
  });
}
