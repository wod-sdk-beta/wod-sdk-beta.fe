// Joins a leader election once the client is ready, and resigns when the scope is disposed.

import { onScopeDispose, shallowRef, toValue, watch, type MaybeRefOrGetter, type ShallowRef } from 'vue';

import { onClientReady } from '../../dom';
import type { Guid } from '../../identifiers';

import { createLeaderElection, type LeaderElection, type LeaderElectionOptions } from '../LeaderElection';

/** Reports this tab's standing in an election, as reactive state. */
export interface LeaderElectionState {
  /** Reports whether this tab currently holds leadership; false before mount and under SSR. */
  readonly isLeader: Readonly<ShallowRef<boolean>>;

  /** Identifies this participant, or null before the election is joined (pre-mount, SSR). */
  readonly id: Readonly<ShallowRef<Guid | null>>;

  /** Surrenders leadership deliberately, handing over to a peer; a no-op when not leading. */
  readonly release: () => void;
}

/**
 * Joins the named election for the scope's lifetime and tracks whether this tab leads.
 * @remarks `isLeader` starts false, so put leader-only work in a `watch` on it.
 * @param name - Tabs sharing it compete for one leadership; a change re-joins.
 * @param options - Timing and channel, read once per join.
 * @returns The current standing and `release`.
 */
export function useLeaderElection(
  name: MaybeRefOrGetter<string>,
  options?: LeaderElectionOptions,
): LeaderElectionState {
  const isLeader = shallowRef(false);
  const id = shallowRef<Guid | null>(null);

  let election: LeaderElection | null = null;
  let offBecome: (() => void) | undefined;
  let offLose: (() => void) | undefined;

  function teardown(): void {
    offBecome?.();
    offLose?.();
    offBecome = undefined;
    offLose = undefined;
    election?.close();
    election = null;
    isLeader.value = false;
    id.value = null;
  }

  function join(): void {
    teardown();

    const next = createLeaderElection(toValue(name), options);
    election = next;

    // Publish the id immediately; leadership itself is decided later, by the transition callbacks.
    isLeader.value = next.isLeader;
    id.value = next.id;

    offBecome = next.onBecomeLeader(() => {
      isLeader.value = true;
      id.value = next.id;
    });
    offLose = next.onLoseLeader(() => {
      isLeader.value = false;
      id.value = next.id;
    });
  }

  onClientReady(join);
  // Non-immediate on purpose: an immediate watcher runs on the server, where the channel's globals are absent.
  watch(() => toValue(name), join);
  onScopeDispose(teardown);

  const release = (): void => {
    election?.release();
  };

  return { isLeader, id, release };
}
