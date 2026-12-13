import { getCurrentInstance, onMounted } from 'vue';

/**
 * Runs `fn` once the client can touch the browser, from any place a browser hook may start: inside a component it
 * waits for mount (`onMounted`), so hydration matches the server; outside one, in an `effectScope`, a Pinia setup
 * store or a plain module, it runs at once. On the server it never runs.
 *
 * `onMounted` alone never fires outside a component, so a hook built on it silently did nothing there. Every browser
 * hook starts through this seam, then releases what it started with `onScopeDispose`.
 *
 * @param fn - The client-only work: subscribe, open, read the platform.
 */
export function onClientReady(fn: () => void): void {
  if (getCurrentInstance()) {
    onMounted(fn);
    return;
  }
  if (typeof window !== 'undefined') fn();
}
