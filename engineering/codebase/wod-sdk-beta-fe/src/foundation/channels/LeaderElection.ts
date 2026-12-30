// Keeps exactly one tab leading, on a heartbeat lease so another takes over when the leader dies.

import { Guid } from '../identifiers';
import { createListenerSet, runIsolated } from '../state/ListenerSet';

import { createSyncChannel } from './CreateSyncChannel';
import type { SyncChannel, SyncChannelOptions } from './SyncChannel';

/** Prefixes the election's channel name so it cannot collide with a consumer's own channel of the same name. */
const ChannelPrefix = 'leader.';

/** Re-asserts leadership this often, in milliseconds. */
const DefaultHeartbeatIntervalMs = 1_000;

/** Presumes the leader dead after this long without a heartbeat, in milliseconds — ~3 missed beats. */
const DefaultTimeoutMs = 3_500;

/** Collects rival claims for this long before concluding an election, in milliseconds. */
const DefaultClaimWindowMs = 150;

/** Defines what a tab tells the others about the lease. */
export const LeaderSignalKind = {
  /** Refers to live leadership: every follower's expiry watchdog restarts. */
  Heartbeat: 'heartbeat',
  /** Refers to a bid for the free lease, which a live leader answers with a heartbeat. */
  Claim: 'claim',
  /** Refers to a lease given up on purpose, so peers re-elect at once. */
  Resign: 'resign',
} as const;

export type LeaderSignalKind = (typeof LeaderSignalKind)[keyof typeof LeaderSignalKind];

/** Carries the election's traffic; `id` names the sender. */
export type LeaderSignal =
  | { readonly kind: typeof LeaderSignalKind.Heartbeat; readonly id: Guid }
  | { readonly kind: typeof LeaderSignalKind.Claim; readonly id: Guid }
  | { readonly kind: typeof LeaderSignalKind.Resign; readonly id: Guid };

/** Defines a participant's position in the election. */
export const LeaderRole = {
  /** Refers to a tab watching a leader's heartbeat, which every tab starts as. */
  Follower: 'follower',
  /** Refers to a tab that bid for the free lease and is waiting out the claim window. */
  Candidate: 'candidate',
  /** Refers to the tab that holds the lease and heartbeats until it resigns, closes or crashes. */
  Leader: 'leader',
} as const;

export type LeaderRole = (typeof LeaderRole)[keyof typeof LeaderRole];

/** Defines the options that tune an election's timing and transport. */
export interface LeaderElectionOptions {
  /** Sets how often the leader re-asserts, in milliseconds; defaults to 1000. */
  readonly heartbeatIntervalMs?: number;

  /** Sets how long a follower tolerates silence before claiming, in milliseconds; defaults to 3500. */
  readonly timeoutMs?: number;

  /** Sets how long a candidate collects rival claims, in milliseconds; defaults to 150. */
  readonly claimWindowMs?: number;

  /** Supplies the channel to run on; `close` leaves an injected one open. */
  readonly channel?: SyncChannel<LeaderSignal>;

  /** Tunes the channel opened when `channel` is omitted; ignored when one is supplied. */
  readonly channelOptions?: SyncChannelOptions;
}

/** Represents this tab's participation in a named election. */
export interface LeaderElection {
  /** Identifies this participant — the same id as the underlying channel's endpoint. */
  readonly id: Guid;

  /** Reports whether this tab currently holds the lease. */
  readonly isLeader: boolean;

  /** Reports this tab's position — `candidate` is the transient state inside a claim window. */
  readonly role: LeaderRole;

  /**
   * Runs `listener` when this tab takes leadership, at once if it already leads.
   * @param listener - Runs on becoming leader; a throw is reported, never rethrown.
   * @returns An idempotent disposer.
   */
  onBecomeLeader(listener: () => void): () => void;

  /**
   * Runs `listener` when a lower id supersedes this tab or `release` is called, never on `close`.
   * @param listener - Runs on losing leadership; a throw is reported, never rethrown.
   * @returns An idempotent disposer.
   */
  onLoseLeader(listener: () => void): () => void;

  /** Gives up leadership and has peers re-elect at once; this tab stays in the election. */
  release(): void;

  /** Resigns if leading, then drops timers and listeners; closes only a channel it opened. */
  close(): void;
}

/**
 * Joins the named election, where one participating tab leads at a time and the longest open one wins a tie.
 * @remarks Never throws; with no transport, as on the server, this tab leads.
 * @param name - Tabs sharing it on the origin compete for one leadership.
 * @param options - Timing and the channel to run on.
 * @returns The participant handle.
 */
export function createLeaderElection(name: string, options?: LeaderElectionOptions): LeaderElection {
  const heartbeatIntervalMs = options?.heartbeatIntervalMs ?? DefaultHeartbeatIntervalMs;
  const timeoutMs = options?.timeoutMs ?? DefaultTimeoutMs;
  const claimWindowMs = options?.claimWindowMs ?? DefaultClaimWindowMs;

  const ownsChannel = options?.channel === undefined;
  const channel =
    options?.channel ?? createSyncChannel<LeaderSignal>(`${ChannelPrefix}${name}`, options?.channelOptions);

  // One id per tab: the channel endpoint's, so a message sender and a leader id match.
  const id = channel.id;

  const becomeListeners = createListenerSet();
  const loseListeners = createListenerSet();

  let role: LeaderRole = LeaderRole.Follower;
  let closed = false;

  let claimTimer: ReturnType<typeof setTimeout> | undefined;
  let watchTimer: ReturnType<typeof setTimeout> | undefined;
  let heartbeatTimer: ReturnType<typeof setInterval> | undefined;

  // Per-campaign scratch, reset at the start of every claim window.
  let lowestRival: Guid | null = null;
  let leaderSeenDuringClaim = false;

  /** Stops the follower's expiry watchdog. */
  function clearWatch(): void {
    if (watchTimer !== undefined) clearTimeout(watchTimer);
    watchTimer = undefined;
  }

  /** Stops the pending claim resolution. */
  function clearClaim(): void {
    if (claimTimer !== undefined) clearTimeout(claimTimer);
    claimTimer = undefined;
  }

  /** Stops the leader's heartbeat. */
  function clearHeartbeat(): void {
    if (heartbeatTimer !== undefined) clearInterval(heartbeatTimer);
    heartbeatTimer = undefined;
  }

  /** (Re)arms the expiry watchdog — every heartbeat heard pushes the presumed-dead deadline out. */
  function armWatch(): void {
    clearWatch();
    if (closed) return;
    watchTimer = setTimeout(beginClaim, timeoutMs);
  }

  /** Drops to follower and resumes watching for a leader. */
  function toFollower(): void {
    role = LeaderRole.Follower;
    armWatch();
  }

  /** Opens a campaign: announce the bid, then judge the responses once the window closes. */
  function beginClaim(): void {
    if (closed || role === LeaderRole.Leader) return;

    clearWatch();
    clearClaim();

    role = LeaderRole.Candidate;
    lowestRival = null;
    leaderSeenDuringClaim = false;

    channel.post({ kind: LeaderSignalKind.Claim, id });
    claimTimer = setTimeout(resolveClaim, claimWindowMs);
  }

  /** Closes the campaign: a live leader or a lower-id rival beats this tab; otherwise it takes the lease. */
  function resolveClaim(): void {
    claimTimer = undefined;
    if (closed || role !== LeaderRole.Candidate) return;

    if (leaderSeenDuringClaim) {
      toFollower();
      return;
    }

    // The total order every candidate applies identically — so exactly one of them concludes it won.
    if (lowestRival !== null && Guid.compare(lowestRival, id) < 0) {
      toFollower();
      return;
    }

    becomeLeader();
  }

  /** Takes the lease: assert it at once, then keep it alive. */
  function becomeLeader(): void {
    if (closed) return;

    role = LeaderRole.Leader;
    clearWatch();
    clearClaim();

    channel.post({ kind: LeaderSignalKind.Heartbeat, id });
    heartbeatTimer = setInterval(() => channel.post({ kind: LeaderSignalKind.Heartbeat, id }), heartbeatIntervalMs);

    becomeListeners.emit();
  }

  /** Gives up the lease and returns to watching, announcing the transition. */
  function stepDown(): void {
    clearHeartbeat();
    role = LeaderRole.Follower;
    armWatch();
    loseListeners.emit();
  }

  const unsubscribe = channel.subscribe((signal) => {
    if (closed) return;

    // A peer on an older bundle could send anything; the union is a compile-time contract only.
    if (typeof signal !== 'object' || signal === null) return;

    switch (signal.kind) {
      case LeaderSignalKind.Heartbeat: {
        if (role === LeaderRole.Leader) {
          // Split brain: the higher id steps down and the lower re-asserts to it.
          if (Guid.compare(signal.id, id) < 0) stepDown();
          else channel.post({ kind: LeaderSignalKind.Heartbeat, id });
          return;
        }

        leaderSeenDuringClaim = true;
        if (role === LeaderRole.Candidate) {
          clearClaim();
          role = LeaderRole.Follower;
        }
        armWatch();
        return;
      }

      case LeaderSignalKind.Claim: {
        // Answering a claim is what makes a live leader discoverable in `claimWindowMs` instead of `timeoutMs`.
        if (role === LeaderRole.Leader) {
          channel.post({ kind: LeaderSignalKind.Heartbeat, id });
          return;
        }

        if (role === LeaderRole.Candidate && (lowestRival === null || Guid.compare(signal.id, lowestRival) < 0)) {
          lowestRival = signal.id;
        }
        return;
      }

      case LeaderSignalKind.Resign: {
        // The graceful path: re-elect now rather than waiting out a lease nobody is holding.
        if (role !== LeaderRole.Leader) beginClaim();
        return;
      }
    }
  });

  beginClaim();

  return {
    id,

    get isLeader(): boolean {
      return role === LeaderRole.Leader;
    },

    get role(): LeaderRole {
      return role;
    },

    onBecomeLeader(listener: () => void): () => void {
      if (closed) return () => undefined;

      const stop = becomeListeners.add(listener);
      // A late subscriber hears the leadership already held.
      if (role === LeaderRole.Leader) runIsolated(listener);

      return stop;
    },

    onLoseLeader(listener: () => void): () => void {
      if (closed) return () => undefined;

      return loseListeners.add(listener);
    },

    release(): void {
      if (closed) return;

      if (role === LeaderRole.Leader) {
        // Steps down before announcing: a synchronous claim must not find a leader still answering.
        stepDown();
        channel.post({ kind: LeaderSignalKind.Resign, id });
        return;
      }

      clearClaim();
      toFollower();
    },

    close(): void {
      if (closed) return;

      // Resigns before going quiet, so peers re-elect now; a killed tab is left to lease expiry.
      if (role === LeaderRole.Leader) channel.post({ kind: LeaderSignalKind.Resign, id });

      closed = true;
      role = LeaderRole.Follower;
      clearWatch();
      clearClaim();
      clearHeartbeat();
      unsubscribe();
      becomeListeners.clear();
      loseListeners.clear();

      if (ownsChannel) channel.close();
    },
  };
}
