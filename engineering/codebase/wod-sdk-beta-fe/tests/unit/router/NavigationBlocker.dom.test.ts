import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, ref } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';

import { BlockerState, useNavigationBlocker, type NavigationBlocker } from '@src/router';

/* The unsaved-changes blocker on a real router: what it holds, what `proceed()` lets through, and what it must not. */

const Blank = { template: '<div />' };
const cleanups: Array<() => void> = [];
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()));

async function open() {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: ['/', '/a', '/b'].map((path) => ({ path, component: Blank })),
  });
  const breaks = new Set<string>();
  // Registered before the blocker, as an app's own guards are, so it breaks a replay the blocker never sees.
  router.beforeEach((to) => {
    if (breaks.has(to.path)) throw new Error('guard bug');
  });
  router.onError(() => undefined);
  await router.push('/');
  const isDirty = ref(true);
  let blocker!: NavigationBlocker;
  const wrapper = mount(
    defineComponent({
      setup() {
        blocker = useNavigationBlocker(isDirty);
        return () => null;
      },
    }),
    { global: { plugins: [router] } },
  );
  cleanups.push(() => wrapper.unmount());
  const go = async (path: string) => {
    await router.push(path).catch(() => undefined);
  };
  return { blocker, breaks, isDirty, go, path: () => router.currentRoute.value.path };
}

describe('useNavigationBlocker', () => {
  it('holds a navigation until proceed runs it, then blocks the next one again', async () => {
    const { blocker, go, path } = await open();
    await go('/a');
    expect(path()).toBe('/');
    expect(blocker.state).toBe(BlockerState.Blocked);
    expect(blocker.location?.path).toBe('/a');

    blocker.proceed();
    expect(blocker.state).toBe(BlockerState.Proceeding);
    await flushPromises();
    expect(path()).toBe('/a');
    expect(blocker.state).toBe(BlockerState.Unblocked);
    expect(blocker.location).toBeNull();

    await go('/b');
    expect(path()).toBe('/a');
    expect(blocker.state).toBe(BlockerState.Blocked);
  });

  it('drops the held navigation on reset', async () => {
    const { blocker, go, path } = await open();
    await go('/a');
    blocker.reset();
    expect(blocker.state).toBe(BlockerState.Unblocked);
    blocker.proceed();
    await flushPromises();
    expect(path()).toBe('/');
  });

  it('blocks again after a released navigation fails before it leaves the page', async () => {
    const { blocker, breaks, go, path } = await open();
    const rejections: Array<unknown> = [];
    const onRejection = (reason: unknown) => rejections.push(reason);
    process.on('unhandledRejection', onRejection);
    cleanups.push(() => process.off('unhandledRejection', onRejection));
    await go('/a');
    breaks.add('/a');

    blocker.proceed();
    await flushPromises();
    await new Promise((resolve) => setImmediate(resolve));
    expect(path()).toBe('/');
    expect(blocker.state).toBe(BlockerState.Unblocked);
    expect(rejections).toEqual([]);

    await go('/b');
    expect(path()).toBe('/');
    expect(blocker.state).toBe(BlockerState.Blocked);
  });

  it('lets a clean page go, and forgets what it held before', async () => {
    const { blocker, isDirty, go, path } = await open();
    await go('/a');
    isDirty.value = false;
    await go('/b');
    expect(path()).toBe('/b');
    expect(blocker.state).toBe(BlockerState.Unblocked);
    expect(blocker.location).toBeNull();
  });

  it('asks before the page unloads only while there is something to lose', async () => {
    const { isDirty } = await open();
    const unload = () => {
      const event = new Event('beforeunload', { cancelable: true });
      window.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(unload()).toBe(true);
    isDirty.value = false;
    await flushPromises();
    expect(unload()).toBe(false);
  });
});
