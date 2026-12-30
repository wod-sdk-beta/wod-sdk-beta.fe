import { shallowRef, type ShallowRef } from 'vue';

import { usePolling } from './UsePolling';

/** Reads the version the host serves now; an empty answer or a failure keeps the last one. */
export type RunningVersionSource = () => Promise<string | null | undefined> | string | null | undefined;

/** Tunes how often the running version is read. */
export interface RunningVersionOptions {
  /** The gap (ms) between reads while the tab is visible and online. Default five minutes. */
  readonly intervalMs?: number;
}

/** The live view a scope gets over the version its host serves. */
export interface RunningVersionHandle {
  /** The version the host served at the last successful read; `null` until one succeeds. */
  readonly version: Readonly<ShallowRef<string | null>>;

  /** Reads now, outside the schedule — after a deployment the app itself started, say. */
  readonly refresh: () => Promise<void>;
}

/** @internal Five minutes: a deployment shows in an open tab within one coffee, at twelve small reads an hour. */
const DefaultIntervalMs = 5 * 60_000;

/**
 * Follows the version the host serves, so a badge can say the tab runs an older build.
 * @remarks Reads on mount, on an interval and on return from hidden or offline.
 * @param load - The read; see `RunningVersionSource`.
 * @param options - The interval.
 * @returns The served version and `refresh`.
 */
export function useRunningVersion(
  load: RunningVersionSource,
  options: RunningVersionOptions = {},
): RunningVersionHandle {
  const version = shallowRef<string | null>(null);
  let started = 0;
  let answered = 0;

  async function refresh(): Promise<void> {
    const read = ++started;
    try {
      const next = await load();
      // An older read that answers last must not put the old version back.
      if (read < answered || typeof next !== 'string' || next.trim() === '') return;
      answered = read;
      version.value = next.trim();
    } catch {
      /* A failed read says nothing about the version; the last answer stands. */
    }
  }

  usePolling(refresh, { intervalMs: options.intervalMs ?? DefaultIntervalMs, immediate: true });

  return { version, refresh };
}
