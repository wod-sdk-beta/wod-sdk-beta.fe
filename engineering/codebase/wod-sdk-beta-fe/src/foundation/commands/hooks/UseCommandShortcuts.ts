// Binds the chord of every available command of a registry.

import { toValue, type MaybeRefOrGetter } from 'vue';

import { useHotkeyMap, type HotkeyOptions } from '../../shortcuts';

import type { CommandContext } from '../Command';
import type { CommandRegistry } from '../CommandRegistry';
import { useCommandRegistryVersion } from './UseCommandRegistry';

/** Tunes command-shortcut binding — every `useHotkeyMap` option, plus the payload passed to the command. */
export interface CommandShortcutOptions extends HotkeyOptions {
  /** Forwarded to `registry.run(id, context)` on every trigger. Read live, so changing it needs no re-binding. */
  readonly context?: MaybeRefOrGetter<CommandContext>;

  /** Notified after a triggered command settles — the seam for closing a palette or logging the outcome. */
  readonly onRun?: (id: string) => void;
}

/** Binds the chord of every available command and runs it on trigger, re-binding on registry changes. */
export function useCommandShortcuts(registry: CommandRegistry, options?: CommandShortcutOptions): void {
  const version = useCommandRegistryVersion(registry);

  const trigger = (id: string): void => {
    void registry.run(id, toValue(options?.context)).then(() => options?.onRun?.(id));
  };

  useHotkeyMap(() => {
    // `version` is the mutation cursor that invalidates the map — touched, then discarded.
    void version.value;
    const bindings: Record<string, (event: KeyboardEvent) => void> = {};
    for (const command of registry.available()) {
      const shortcut = command.shortcut;
      if (shortcut === undefined) continue;
      const id = command.id;
      bindings[shortcut] = () => trigger(id);
    }
    return bindings;
  }, options);
}
