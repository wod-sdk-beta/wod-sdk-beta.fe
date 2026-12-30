// Opens one channel once the client is ready and closes it when the scope is disposed.

import { onScopeDispose, toValue, watch, type MaybeRefOrGetter } from 'vue';

import { onClientReady } from '../../dom';
import { createSyncChannel } from '../CreateSyncChannel';
import type { SyncChannel, SyncChannelOptions, SyncListener } from '../SyncChannel';

/**
 * Opens a cross-tab channel for the scope's lifetime and subscribes `onMessage` to it.
 * @remarks `post` reaches other tabs only, and does nothing before mount, after disposal or on the server.
 * @typeParam TMessage - The payload tabs agree on.
 * @param name - Tabs using it on this origin are peers; a change re-opens.
 * @param onMessage - Runs for each message from another tab.
 * @param options - Transport and storage, read once when the channel opens.
 * @returns The `post` function.
 */
export function useSyncChannel<TMessage>(
  name: MaybeRefOrGetter<string>,
  onMessage?: SyncListener<TMessage>,
  options?: SyncChannelOptions,
): (message: TMessage) => void {
  let channel: SyncChannel<TMessage> | null = null;
  let unsubscribe: (() => void) | undefined;

  function teardown(): void {
    unsubscribe?.();
    unsubscribe = undefined;
    channel?.close();
    channel = null;
  }

  function open(): void {
    teardown();

    const next = createSyncChannel<TMessage>(toValue(name), options);
    channel = next;

    // The subscription forwards rather than capturing, which is what lets the watcher depend on `name` alone.
    unsubscribe = next.subscribe((message, envelope) => {
      onMessage?.(message, envelope);
    });
  }

  onClientReady(open);
  // Non-immediate on purpose: an immediate watcher runs on the server, where `BroadcastChannel` is absent.
  watch(() => toValue(name), open);
  onScopeDispose(teardown);

  return (message: TMessage): void => {
    channel?.post(message);
  };
}
