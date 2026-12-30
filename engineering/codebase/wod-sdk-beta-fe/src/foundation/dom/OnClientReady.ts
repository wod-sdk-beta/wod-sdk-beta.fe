import { getCurrentInstance, onMounted } from 'vue';

/**
 * Runs `fn` once the browser is there: after mount in a component, at once in a scope, never on a server.
 *
 * @param fn The client-only work: subscribe, open, read the platform.
 */
export function onClientReady(fn: () => void): void {
  if (getCurrentInstance()) {
    onMounted(fn);
    return;
  }
  if (typeof window !== 'undefined') fn();
}
