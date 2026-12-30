import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent } from 'vue';

import { memoryBroker, type StorageBroker } from '@src/foundation/storage';
import { clearPersistedRoute, createAppRouter, requireAuth, RouterHistoryMode } from '@src/router';

const Page = defineComponent({ render: () => null });
const Key = 'app1:route';

afterEach(() => {
  window.localStorage.clear();
});

function memoryRouter(
  routePersistence?: { storageKey: string; broker?: StorageBroker },
  routes: Parameters<typeof createAppRouter>[0] = [],
) {
  return createAppRouter(
    [
      { path: '/', component: Page },
      { path: '/a', component: Page },
      { path: '/b', component: Page },
      { path: '/sign-in', component: Page },
      ...routes,
    ],
    { history: RouterHistoryMode.Memory, restoreScroll: false, routePersistence },
  );
}

describe('route persistence', () => {
  it('persists nothing by default', async () => {
    const router = memoryRouter();

    await router.push('/a?token=x');

    expect(window.localStorage.length).toBe(0);
  });

  it("persists the path only, under the app's key", async () => {
    const router = memoryRouter({ storageKey: Key });

    await router.push('/a?token=x#frag');

    expect(window.localStorage.getItem(Key)).toBe('/a');
    expect(window.localStorage.length).toBe(1);
  });

  it('restores the saved path when the app opens at its root', async () => {
    window.localStorage.setItem(Key, '/a');
    const router = memoryRouter({ storageKey: Key });

    await router.push('/');

    expect(router.currentRoute.value.path).toBe('/a');
  });

  it('restores only once, so a later visit to the root stays there', async () => {
    window.localStorage.setItem(Key, '/a');
    const router = memoryRouter({ storageKey: Key });

    await router.push('/');
    await router.push('/b');
    await router.push('/');

    expect(router.currentRoute.value.path).toBe('/');
  });

  it('does not restore when the app opens somewhere other than its root', async () => {
    window.localStorage.setItem(Key, '/a');
    const router = memoryRouter({ storageKey: Key });

    await router.push('/b');

    expect(router.currentRoute.value.path).toBe('/b');
  });

  it('sends a restored path through its guards', async () => {
    window.localStorage.setItem(Key, '/private');
    const router = memoryRouter({ storageKey: Key }, [
      { path: '/private', component: Page, guard: requireAuth({ isAuthenticated: () => false }) },
    ]);

    await router.push('/');

    expect(router.currentRoute.value.path).toBe('/sign-in');
    expect(router.currentRoute.value.query['returnUrl']).toBe('/private');
  });

  it('restores before a guard on the root answers, and keeps the saved path through sign-in', async () => {
    window.localStorage.setItem(Key, '/private');
    const isSignedIn = { value: false };
    const guard = requireAuth({ isAuthenticated: () => isSignedIn.value });
    const router = createAppRouter(
      [
        { path: '/', component: Page, guard, children: [{ path: 'private', component: Page }] },
        { path: '/sign-in', component: Page },
      ],
      { history: RouterHistoryMode.Memory, restoreScroll: false, routePersistence: { storageKey: Key } },
    );

    await router.push('/');
    expect(router.currentRoute.value.path).toBe('/sign-in');
    expect(router.currentRoute.value.query['returnUrl']).toBe('/private');
    expect(window.localStorage.getItem(Key)).toBe('/private');

    // The app is closed on its sign-in page and opened again, now signed in.
    isSignedIn.value = true;
    const reopened = memoryRouter({ storageKey: Key }, [{ path: '/private', component: Page, guard }]);
    await reopened.push('/');
    expect(reopened.currentRoute.value.path).toBe('/private');
  });

  it('restores for an app whose root only redirects', async () => {
    window.localStorage.setItem(Key, '/a');
    const router = createAppRouter(
      [
        { path: '/', redirect: '/b' },
        { path: '/a', component: Page },
        { path: '/b', component: Page },
      ],
      { history: RouterHistoryMode.Memory, restoreScroll: false, routePersistence: { storageKey: Key } },
    );

    await router.push('/');

    expect(router.currentRoute.value.path).toBe('/a');
  });

  it('neither saves nor restores an address no page answers', async () => {
    window.localStorage.setItem(Key, '/a');
    const router = memoryRouter({ storageKey: Key });
    await router.push('/no-such-page');
    expect(window.localStorage.getItem(Key)).toBe('/a');

    window.localStorage.setItem(Key, '/removed-page');
    const reopened = memoryRouter({ storageKey: Key });
    await reopened.push('/');
    expect(reopened.currentRoute.value.path).toBe('/');
  });

  it('refuses a tampered saved value', async () => {
    window.localStorage.setItem(Key, '//evil');
    const router = memoryRouter({ storageKey: Key });

    await router.push('/');

    expect(router.currentRoute.value.path).toBe('/');
  });

  it('keeps the saved path of another app on the origin', async () => {
    window.localStorage.setItem('app2:route', '/b');
    const router = memoryRouter({ storageKey: Key });

    await router.push('/a');

    expect(window.localStorage.getItem('app2:route')).toBe('/b');
    expect(window.localStorage.getItem(Key)).toBe('/a');
  });

  it('keeps the path in the broker it is given, never in localStorage', async () => {
    const broker = memoryBroker();
    broker.write(Key, '/a');
    const router = memoryRouter({ storageKey: Key, broker });

    await router.push('/');
    expect(router.currentRoute.value.path).toBe('/a');
    await router.push('/b');

    expect(broker.read(Key)).toBe('/b');
    expect(window.localStorage.length).toBe(0);

    clearPersistedRoute(Key, broker);
    expect(broker.read(Key)).toBeNull();
  });

  it('ignores a stored value that is not a path', async () => {
    const broker = memoryBroker();
    broker.write(Key, { path: '/a' });
    const router = memoryRouter({ storageKey: Key, broker });

    await router.push('/');

    expect(router.currentRoute.value.path).toBe('/');
  });

  it('removes the saved path with clearPersistedRoute', async () => {
    const router = memoryRouter({ storageKey: Key });
    await router.push('/a');
    expect(window.localStorage.getItem(Key)).toBe('/a');

    clearPersistedRoute(Key);

    expect(window.localStorage.getItem(Key)).toBeNull();
  });
});
