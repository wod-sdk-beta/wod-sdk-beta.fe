// The cross-tab wire contract every transport, hook and test double shares.

import type { Guid } from '../identifiers';
import type { StorageBroker } from '../storage';

/** Wraps one payload with its sender, sequence and time, the same on every real transport. */
export interface SyncEnvelope<TMessage> {
  /** Identifies the tab that posted the message; the receiver drops an envelope whose sender is itself. */
  readonly sender: Guid;

  /** Counts posts from this sender, starting at 0 — makes each fallback write unique and each delivery de-dupable. */
  readonly seq: number;

  /** Records the post time in epoch milliseconds, as read from the channel's clock. */
  readonly timestamp: number;

  /** Carries the caller's payload, unvalidated at runtime. */
  readonly message: TMessage;
}

/** Hears a message from another tab, with its envelope second. */
export type SyncListener<TMessage> = (message: TMessage, envelope: SyncEnvelope<TMessage>) => void;

/** Defines a channel's delivery mechanism; an explicit one is for tests or a deliberately weaker path. */
export const SyncTransport = {
  /** Refers to the best mechanism available here, never reported back by a channel. */
  Auto: 'auto',
  /** Refers to delivery over `BroadcastChannel`, with no storage write per post. */
  Broadcast: 'broadcast',
  /** Refers to delivery over the `storage` event, for browsers without `BroadcastChannel`. */
  Storage: 'storage',
  /** Refers to no delivery: posts are dropped and no listener fires, as on the server. */
  Inert: 'inert',
} as const;

export type SyncTransport = (typeof SyncTransport)[keyof typeof SyncTransport];

/** Names the transport a channel actually resolved to — `auto` is a request, never an answer. */
export type ResolvedSyncTransport = Exclude<SyncTransport, typeof SyncTransport.Auto>;

/** Defines the options that tune how a sync channel finds its peers. */
export interface SyncChannelOptions {
  /** The delivery mechanism, `auto` by default; an unavailable one degrades to the next. */
  readonly transport?: SyncTransport;

  /** Supplies the persistence seam the `storage` fallback writes through; defaults to `localStorageBroker`. */
  readonly broker?: StorageBroker;

  /** Prefixes the `storage` fallback's key, isolating one app's channels from another's; defaults to `wod.sync`. */
  readonly keyPrefix?: string;

  /** Pins this endpoint's tab id instead of minting one — for deterministic tie-breaks in tests. */
  readonly id?: Guid;

  /** Supplies the clock stamped onto each envelope; defaults to `Date.now`. */
  readonly now?: () => number;
}

/** One tab's endpoint on a named channel; every method is total, even after close or with no browser. */
export interface SyncChannel<TMessage> {
  /** Names the channel; every endpoint sharing this name on the origin is a peer. */
  readonly name: string;

  /** Identifies this endpoint (this tab) — stable for the channel's lifetime. */
  readonly id: Guid;

  /** Reports the mechanism this endpoint resolved to; `inert` means no peer will ever be reached. */
  readonly transport: ResolvedSyncTransport;

  /** Reports whether `close` has run — a closed channel neither sends nor delivers. */
  readonly isClosed: boolean;

  /** Sends `message` to every OTHER endpoint on the channel; never delivers to this one, and never throws. */
  post(message: TMessage): void;

  /** Registers `listener` for messages from other tabs; returns an idempotent disposer that unsubscribes it. */
  subscribe(listener: SyncListener<TMessage>): () => void;

  /** Detaches every listener and releases the underlying transport; idempotent. */
  close(): void;
}
