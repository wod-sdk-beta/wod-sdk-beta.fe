// An in-process channel hub for tests that delivers synchronously inside `post`.

import { Guid } from '../identifiers';
import { createListenerSet } from '../state/ListenerSet';

import { SyncTransport, type SyncChannel, type SyncEnvelope, type SyncListener } from './SyncChannel';

/** One endpoint's private state inside a hub, kept as the erased shape the hub can store uniformly. */
interface HubEndpoint {
  /** Identifies the endpoint, mirroring the channel's own id. */
  readonly id: Guid;

  /** Names the channel this endpoint is joined to; delivery is scoped to a matching name. */
  readonly name: string;

  /** Hands one envelope to this endpoint's listeners. */
  receive(envelope: SyncEnvelope<unknown>): void;

  /** Reports whether the endpoint has closed and should be skipped. */
  isClosed(): boolean;

  close(): void;
}

/** Represents an isolated in-process message bus standing in for one origin's set of browser tabs. */
export interface MemorySyncHub {
  /**
   * Opens another endpoint on `name`, as another tab would.
   * @typeParam TMessage - The payload its endpoints share.
   * @param name - Only endpoints sharing it exchange messages.
   * @param id - Pins the endpoint's id for deterministic tie-breaks; a v7 GUID by default.
   * @returns A channel backed by this hub.
   */
  channel<TMessage>(name: string, id?: Guid): SyncChannel<TMessage>;

  /** Counts the endpoints that are still open, across every channel name — the leak check after a teardown. */
  readonly openCount: number;

  /** Closes every endpoint and empties the hub, so one test cannot leak peers into the next. */
  reset(): void;
}

/**
 * Builds an isolated in-memory hub for testing cross-tab logic under fake timers.
 * @returns A hub that opens `SyncChannel` endpoints.
 */
export function memorySyncHub(): MemorySyncHub {
  const endpoints = new Set<HubEndpoint>();

  return {
    channel<TMessage>(name: string, id?: Guid): SyncChannel<TMessage> {
      const endpointId = id ?? Guid.createV7();
      const listeners = createListenerSet<Parameters<SyncListener<TMessage>>>();
      let seq = 0;
      let closed = false;

      /** Fans an envelope out to this endpoint's listeners, isolating a throwing one exactly as production does. */
      function receive(envelope: SyncEnvelope<unknown>): void {
        if (closed) return;

        const typed = envelope as SyncEnvelope<TMessage>;
        listeners.emit(typed.message, typed);
      }

      const endpoint: HubEndpoint = {
        id: endpointId,
        name,
        receive,
        isClosed: () => closed,
        close: () => {
          if (closed) return;
          closed = true;
          listeners.clear();
          endpoints.delete(endpoint);
        },
      };
      endpoints.add(endpoint);

      return {
        name,
        id: endpointId,
        transport: SyncTransport.Broadcast,

        get isClosed(): boolean {
          return closed;
        },

        post(message: TMessage): void {
          if (closed) return;

          const envelope: SyncEnvelope<TMessage> = {
            sender: endpointId,
            seq: seq++,
            timestamp: Date.now(),
            message,
          };

          // Copies the set first, since a listener may open or close an endpoint while reacting.
          for (const peer of [...endpoints]) {
            if (peer === endpoint) continue;
            if (peer.name !== name) continue;
            if (peer.isClosed()) continue;
            peer.receive(envelope);
          }
        },

        subscribe(listener: SyncListener<TMessage>): () => void {
          if (closed) return () => undefined;

          return listeners.add(listener);
        },

        close: endpoint.close,
      };
    },

    get openCount(): number {
      let open = 0;
      for (const endpoint of endpoints) if (!endpoint.isClosed()) open += 1;
      return open;
    },

    reset(): void {
      for (const endpoint of [...endpoints]) endpoint.close();
    },
  };
}
