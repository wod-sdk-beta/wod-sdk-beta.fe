// The channel factory: `BroadcastChannel`, then the `storage` event, then inert, with one dispatch path.

import { Guid } from '../identifiers';
import { createListenerSet } from '../state/ListenerSet';
import { localStorageBroker, type StorageBroker } from '../storage';

import {
  SyncTransport,
  type ResolvedSyncTransport,
  type SyncChannel,
  type SyncChannelOptions,
  type SyncEnvelope,
  type SyncListener,
} from './SyncChannel';

/** Namespaces the `storage` fallback's keys so one app's channels never collide with another's on a shared origin. */
const DefaultKeyPrefix = 'wod.sync';

/** Moves envelopes for one channel; the strategy behind a `SyncChannel`, chosen once at construction. */
interface TransportBinding {
  /** Names the mechanism, surfaced as `channel.transport`. */
  readonly kind: ResolvedSyncTransport;

  /** Puts one envelope on the wire; swallows every failure. */
  send(envelope: SyncEnvelope<unknown>): void;

  /** Releases listeners and handles; idempotent. */
  dispose(): void;
}

/** Confirms a value carries the envelope's metadata; the payload inside is NOT validated (see `SyncChannel.ts`). */
function isEnvelope(value: unknown): value is SyncEnvelope<unknown> {
  if (typeof value !== 'object' || value === null) return false;

  const candidate = value as { sender?: unknown; seq?: unknown; timestamp?: unknown };
  return (
    typeof candidate.sender === 'string' &&
    typeof candidate.seq === 'number' &&
    Number.isSafeInteger(candidate.seq) &&
    candidate.seq >= 0 &&
    typeof candidate.timestamp === 'number' &&
    Number.isFinite(candidate.timestamp) &&
    'message' in candidate
  );
}

/** Reads a storage event's `key` without assuming a complete `StorageEvent`. */
function readEventKey(event: Event): string | null {
  const candidate = (event as Event & { readonly key?: unknown }).key;
  return typeof candidate === 'string' ? candidate : null;
}

/** Resolves `window`, or null under SSR — mirrors `StorageBroker`'s guard, including the throwing-getter case. */
function resolveWindow(): Window | null {
  if (typeof window === 'undefined') return null;

  try {
    return typeof window.addEventListener === 'function' ? window : null;
  } catch {
    return null;
  }
}

/** Binds a real `BroadcastChannel`, or null when the API is absent (SSR, older Safari). */
function bindBroadcast(name: string, onEnvelope: (raw: unknown) => void): TransportBinding | null {
  if (typeof BroadcastChannel === 'undefined') return null;

  let channel: BroadcastChannel;
  try {
    channel = new BroadcastChannel(name);
  } catch {
    // A hostile or partial implementation — fall through to the next rung rather than fail construction.
    return null;
  }

  const onMessage = (event: MessageEvent): void => onEnvelope(event.data);
  channel.addEventListener('message', onMessage);

  return {
    kind: SyncTransport.Broadcast,
    send(envelope) {
      try {
        channel.postMessage(envelope);
      } catch {
        // `DataCloneError` for a non-cloneable payload, or a closed channel.
      }
    },
    dispose() {
      try {
        channel.removeEventListener('message', onMessage);
        channel.close();
      } catch {
        // Already torn down by a navigation — nothing to recover.
      }
    },
  };
}

/** Binds the `storage`-event fallback over a `StorageBroker`, or null under SSR. */
function bindStorage(key: string, broker: StorageBroker, onEnvelope: (raw: unknown) => void): TransportBinding | null {
  const view = resolveWindow();
  if (view === null) return null;

  // The value is read back through the broker, so its encoding stays the one source of truth.
  const onStorage = (event: Event): void => {
    if (readEventKey(event) !== key) return;
    const raw = (event as StorageEvent).newValue;
    if (typeof raw === 'string') {
      try {
        onEnvelope(JSON.parse(raw));
      } catch {
        /* Ignore malformed transport data. */
      }
    } else if (raw === undefined) onEnvelope(broker.read<unknown>(key));
  };

  view.addEventListener('storage', onStorage);

  return {
    kind: SyncTransport.Storage,
    send(envelope) {
      broker.write(key, envelope);
    },
    dispose() {
      view.removeEventListener('storage', onStorage);
    },
  };
}

/** The no-peer binding — SSR, or a browser with neither mechanism. Sends nowhere and receives nothing. */
const inertBinding: TransportBinding = {
  kind: SyncTransport.Inert,
  send() {
    // No peers exist; a single-tab app behaves correctly with every message dropped.
  },
  dispose() {
    // Nothing was ever attached.
  },
};

/** Walks the transport ladder from the requested rung down, returning the first binding that attaches. */
function bind(
  requested: SyncChannelOptions['transport'],
  name: string,
  key: string,
  broker: StorageBroker,
  onEnvelope: (raw: unknown) => void,
): TransportBinding {
  if (requested === SyncTransport.Inert) return inertBinding;
  if (requested === SyncTransport.Storage) return bindStorage(key, broker, onEnvelope) ?? inertBinding;
  if (requested === SyncTransport.Broadcast) return bindBroadcast(name, onEnvelope) ?? inertBinding;

  return bindBroadcast(name, onEnvelope) ?? bindStorage(key, broker, onEnvelope) ?? inertBinding;
}

/**
 * Opens this tab's endpoint on the named channel; posts reach every other tab, never this one.
 * @remarks Falls back from `BroadcastChannel` to the `storage` event, then to inert, and never throws.
 * @typeParam TMessage - The payload tabs agree on; unchecked at runtime.
 * @param name - The channel name its peers share on the origin.
 * @param options - The transport, storage seam, key prefix, pinned id and clock.
 * @returns The endpoint, with its id and resolved transport.
 */
export function createSyncChannel<TMessage>(name: string, options?: SyncChannelOptions): SyncChannel<TMessage> {
  // v7 ids sort by creation time, which the leader election's tie-break relies on.
  const id = options?.id ?? Guid.createV7();
  const now = options?.now ?? Date.now;
  const broker = options?.broker ?? localStorageBroker;
  const key = `${options?.keyPrefix ?? DefaultKeyPrefix}.${name}`;

  const listeners = createListenerSet<Parameters<SyncListener<TMessage>>>();
  let seq = 0;
  let closed = false;

  // `sender:seq` of the last delivered envelope, since the fallback can dispatch one write twice.
  let lastStamp: string | null = null;

  /** Applies every receiving rule once, for every transport: shape, self, duplicate, then fan out safely. */
  function deliver(raw: unknown): void {
    if (closed) return;
    if (!isEnvelope(raw)) return;

    // `BroadcastChannel` never delivers to the sender; the fallback needs this to match.
    if (raw.sender === id) return;

    const stamp = `${raw.sender}:${raw.seq}`;
    if (stamp === lastStamp) return;
    lastStamp = stamp;

    // `TMessage` cannot be checked at runtime, so a peer's payload is taken at its word here.
    const envelope = raw as SyncEnvelope<TMessage>;

    // One bad listener must not strand the others, and must not surface inside a browser event dispatch.
    listeners.emit(envelope.message, envelope);
  }

  const binding = bind(options?.transport ?? SyncTransport.Auto, name, key, broker, deliver);

  return {
    name,
    id,
    transport: binding.kind,

    get isClosed(): boolean {
      return closed;
    },

    post(message: TMessage): void {
      if (closed) return;

      const envelope: SyncEnvelope<TMessage> = { sender: id, seq: seq++, timestamp: now(), message };
      binding.send(envelope);
    },

    subscribe(listener: SyncListener<TMessage>): () => void {
      if (closed) return () => undefined;

      return listeners.add(listener);
    },

    close(): void {
      if (closed) return;

      closed = true;
      listeners.clear();
      binding.dispose();
    },
  };
}
