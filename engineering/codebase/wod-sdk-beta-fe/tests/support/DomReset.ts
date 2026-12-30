import { disableAutoUnmount, enableAutoUnmount } from '@vue/test-utils';
import { afterEach, vi } from 'vitest';

/*
 * Setup file of the dom project. Its files share one happy-dom window and one module graph per worker
 * (`isolate: false`), so what one test leaves behind would reach the next file. After-hooks run last-registered first:
 * the test file's own `afterEach`, then the unmount of every wrapper, then this reset.
 */
afterEach(() => {
  vi.useRealTimers();
  // A stubbed `localStorage` would otherwise be the one cleared here; `unstubGlobals` only runs before the next test.
  vi.unstubAllGlobals();
  document.body.innerHTML = '';
  window.localStorage.clear();
  window.sessionStorage.clear();
});

/*
 * happy-dom caches each storage method on the instance at its first read, so a spy standing on `Storage.prototype` at
 * that moment would stay for every later file. An accessor reads the prototype's current method each time instead.
 */
for (const storage of [window.localStorage, window.sessionStorage]) {
  const prototype = Object.getPrototypeOf(storage) as Record<string, (...args: Array<unknown>) => unknown>;
  for (const method of ['getItem', 'setItem', 'removeItem', 'clear', 'key']) {
    Object.defineProperty(storage, method, { configurable: true, get: () => prototype[method]!.bind(storage) });
  }
}

/* `@vue/test-utils` lives as long as the worker and refuses a second enable, so each file starts it over. */
disableAutoUnmount();
enableAutoUnmount(afterEach);
