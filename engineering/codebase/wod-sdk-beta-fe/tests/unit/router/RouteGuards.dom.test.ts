import { flushPromises } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import { RouterView } from 'vue-router';

import { createAppRouter, requireAuth, RouterHistoryMode, type AuthGate, type RouteGuard } from '@src/router';

const Page = defineComponent({ render: () => null });
const Layout = defineComponent({ render: () => h(RouterView) });

function memoryRouter(routes: Parameters<typeof createAppRouter>[0]) {
  return createAppRouter(
    [
      { path: '/', component: Page },
      { path: '/sign-in', component: Page },
      { path: '/denied', component: Page },
      { path: '/home', component: Page },
      ...routes,
    ],
    { history: RouterHistoryMode.Memory, restoreScroll: false },
  );
}

describe('route guards', () => {
  it('re-runs a guard when only the params change', async () => {
    const guard: RouteGuard = ({ params }) => (params['org'] === 'b' ? { redirect: '/denied' } : true);
    const router = memoryRouter([{ path: '/orgs/:org', component: Page, guard }]);

    await router.push('/orgs/a');
    expect(router.currentRoute.value.path).toBe('/orgs/a');
    await router.push('/orgs/b');

    expect(router.currentRoute.value.path).toBe('/denied');
  });

  it('runs a layout guard on every move between its children', async () => {
    const guard = vi.fn<RouteGuard>(() => true);
    const router = memoryRouter([
      {
        path: '/app',
        component: Layout,
        guard,
        children: [
          { path: 'x', component: Page },
          { path: 'y', component: Page },
        ],
      },
    ]);

    await router.push('/app/x');
    await router.push('/app/y');

    expect(router.currentRoute.value.path).toBe('/app/y');
    expect(guard).toHaveBeenCalledTimes(2);
  });

  it('runs a layout guard again on a query-only and a hash-only change', async () => {
    const guard = vi.fn<RouteGuard>(() => true);
    const router = memoryRouter([{ path: '/list', component: Page, guard }]);

    await router.push('/list');
    await router.push('/list?page=2');
    await router.push('/list?page=2#row');

    expect(guard).toHaveBeenCalledTimes(3);
  });

  it('lets a layout guard see a sign-out on the next link', async () => {
    let signedIn = true;
    const router = memoryRouter([
      {
        path: '/app',
        component: Layout,
        guard: requireAuth({ isAuthenticated: () => signedIn }),
        children: [
          { path: 'x', component: Page },
          { path: 'y', component: Page },
        ],
      },
    ]);

    await router.push('/app/x');
    expect(router.currentRoute.value.path).toBe('/app/x');
    signedIn = false;
    await router.push('/app/y');

    expect(router.currentRoute.value.path).toBe('/sign-in');
    expect(router.currentRoute.value.query['returnUrl']).toBe('/app/y');
  });

  it('runs guards parent first', async () => {
    const calls: Array<string> = [];
    const router = memoryRouter([
      {
        path: '/p',
        component: Layout,
        guard: () => {
          calls.push('parent');
          return true;
        },
        children: [
          {
            path: 'c',
            component: Page,
            guard: () => {
              calls.push('child');
              return true;
            },
          },
        ],
      },
    ]);

    await router.push('/p/c');

    expect(calls).toEqual(['parent', 'child']);
    expect(router.currentRoute.value.path).toBe('/p/c');
  });

  it('lets the first redirect win and leaves the later guards uncalled', async () => {
    const child = vi.fn<RouteGuard>(() => true);
    const router = memoryRouter([
      {
        path: '/p',
        component: Layout,
        guard: () => ({ redirect: '/denied' }),
        children: [{ path: 'c', component: Page, guard: child }],
      },
    ]);

    await router.push('/p/c');

    expect(router.currentRoute.value.path).toBe('/denied');
    expect(child).not.toHaveBeenCalled();
  });

  it('runs a chain of guards in order and stops at the first redirect', async () => {
    const calls: Array<string> = [];
    const router = memoryRouter([
      {
        path: '/chain',
        component: Page,
        guard: [
          () => {
            calls.push('first');
            return { redirect: '/home' };
          },
          () => {
            calls.push('second');
            return true;
          },
        ],
      },
    ]);

    await router.push('/chain');

    expect(calls).toEqual(['first']);
    expect(router.currentRoute.value.path).toBe('/home');
  });

  it('runs a guarded redirect after its guards', async () => {
    const guard = vi.fn<RouteGuard>(() => true);
    const router = memoryRouter([
      { path: '/old', guard, redirect: '/home' },
      { path: '/blocked', guard: () => ({ redirect: '/denied' }), redirect: '/home' },
    ]);

    await router.push('/old');
    expect(guard).toHaveBeenCalledTimes(1);
    expect(router.currentRoute.value.path).toBe('/home');

    await router.push('/blocked');
    expect(router.currentRoute.value.path).toBe('/denied');
  });

  it('runs a guarded redirect only while its record is the deepest match', async () => {
    const router = memoryRouter([
      {
        path: '/parent',
        component: Layout,
        guard: () => true,
        redirect: '/parent/first',
        children: [
          { path: 'first', component: Page },
          { path: 'second', component: Page },
        ],
      },
    ]);

    await router.push('/parent');
    expect(router.currentRoute.value.path).toBe('/parent/first');
    await router.push('/parent/second');

    expect(router.currentRoute.value.path).toBe('/parent/second');
  });

  it('fails the navigation through onError when a guard throws', async () => {
    const router = memoryRouter([
      {
        path: '/boom',
        component: Page,
        guard: () => {
          throw new Error('guard failed');
        },
      },
    ]);
    const onError = vi.fn();
    router.onError(onError);

    await router.push('/boom').catch(() => undefined);

    expect(onError).toHaveBeenCalledOnce();
    expect(router.currentRoute.value.path).toBe('/');
  });

  it('runs the guards of the first navigation', async () => {
    const guard = vi.fn<RouteGuard>(() => ({ redirect: '/home' }));
    const router = memoryRouter([{ path: '/start', component: Page, guard }]);

    await router.push('/start');

    expect(guard).toHaveBeenCalledOnce();
    expect(router.currentRoute.value.path).toBe('/home');
  });

  it('aborts the signal of a superseded navigation', async () => {
    const signals: Array<AbortSignal> = [];
    const hang: RouteGuard = ({ signal }) => {
      signals.push(signal);
      return new Promise<never>(() => undefined);
    };
    const router = memoryRouter([
      { path: '/a', component: Page, guard: hang },
      { path: '/b', component: Page },
    ]);

    void router.push('/a');
    await vi.waitFor(() => expect(signals).toHaveLength(1));
    expect(signals[0]?.aborted).toBe(false);
    await router.push('/b');

    expect(signals[0]?.aborted).toBe(true);
    expect(router.currentRoute.value.path).toBe('/b');
  });

  it('keeps the signal of the finished navigation live until the next one starts', async () => {
    const signals: Array<AbortSignal> = [];
    const router = memoryRouter([
      {
        path: '/a',
        component: Page,
        guard: ({ signal }) => {
          signals.push(signal);
          return true;
        },
      },
    ]);

    await router.push('/a');

    expect(signals[0]?.aborted).toBe(false);
  });
});

describe('requireAuth', () => {
  it('hands the gate the navigation signal', async () => {
    const isAuthenticated = vi.fn<AuthGate['isAuthenticated']>(() => true);
    const router = memoryRouter([{ path: '/private', component: Page, guard: requireAuth({ isAuthenticated }) }]);

    await router.push('/private');

    expect(isAuthenticated).toHaveBeenCalledOnce();
    expect(isAuthenticated.mock.calls[0]?.[0]).toBeInstanceOf(AbortSignal);
  });

  it('does not send a superseded navigation to sign-in when its wait ends false', async () => {
    // The auth bridge answers `false` to an aborted wait; the engine must not read that as signed out.
    const gate = {
      isAuthenticated: (signal: AbortSignal) =>
        new Promise<boolean>((resolve) => signal.addEventListener('abort', () => resolve(false), { once: true })),
    };
    const router = memoryRouter([
      { path: '/private', component: Page, guard: requireAuth(gate) },
      { path: '/other', component: Page },
    ]);

    void router.push('/private');
    await flushPromises();
    await router.push('/other');
    await flushPromises();

    expect(router.currentRoute.value.path).toBe('/other');
  });

  it('accepts a synchronous gate', async () => {
    const router = memoryRouter([
      { path: '/private', component: Page, guard: requireAuth({ isAuthenticated: () => false }) },
    ]);

    await router.push('/private?x=1');

    expect(router.currentRoute.value.path).toBe('/sign-in');
    expect(router.currentRoute.value.query['returnUrl']).toBe('/private?x=1');
  });
});
