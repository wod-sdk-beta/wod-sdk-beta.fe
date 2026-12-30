/** Reads `navigator.onLine`; online where there is no `navigator`, no property, or the read throws. */
export function readOnlineStatus(): boolean {
  try {
    if (typeof navigator === 'undefined') return true;
    return navigator.onLine !== false;
  } catch {
    return true;
  }
}

/**
 * Subscribes to the window `online` and `offline` events; a no-op without a `window`.
 *
 * @param listener Called with the new status.
 * @returns The disposer, safe to call twice.
 */
export function subscribeOnline(listener: (online: boolean) => void): () => void {
  if (typeof window === 'undefined') return () => undefined;

  const target = window;
  const onOnline = (): void => listener(true);
  const onOffline = (): void => listener(false);

  target.addEventListener('online', onOnline);
  target.addEventListener('offline', onOffline);

  let detached = false;
  return () => {
    if (detached) return;
    detached = true;
    target.removeEventListener('online', onOnline);
    target.removeEventListener('offline', onOffline);
  };
}
