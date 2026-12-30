// Pins three router behaviours the other router tests leave open: the legacy `returnTo` key is read from no source,
// the saved-route restore refuses what the same-origin rule refuses, and the sign-in page is recognised by the path
// the caller gives, not a fixed one.
import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';

import { createAppRouter, resolveReturnUrl, RouterHistoryMode, signInRedirect, useReturnUrl } from '@src/router';

const Page = defineComponent({ render: () => null });
const Key = 'app1:route';
const wrappers: Array<ReturnType<typeof mount>> = [];

afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
  window.localStorage.clear();
});

function memoryRouter(routes: Parameters<typeof createAppRouter>[0] = [], routePersistence?: { storageKey: string }) {
  return createAppRouter(
    [
      { path: '/', component: Page },
      { path: '/a', component: Page },
      { path: '/b', component: Page },
      { path: '/p', component: Page },
      { path: '/sign-in', component: Page },
      ...routes,
    ],
    { history: RouterHistoryMode.Memory, restoreScroll: false, routePersistence },
  );
}

describe('resolveReturnUrl ignores the legacy returnTo key', () => {
  it('ignores returnTo in a parsed query object', () => {
    expect(resolveReturnUrl({ returnTo: '/a' })).toBe('/');
    expect(resolveReturnUrl({ returnTo: '/a' }, '/home')).toBe('/home');
    expect(resolveReturnUrl({ returnTo: ['/a', '/b'] }, '/home')).toBe('/home');
  });

  it('ignores returnTo in a URLSearchParams', () => {
    expect(resolveReturnUrl(new URLSearchParams({ returnTo: '/a' }))).toBe('/');
    expect(resolveReturnUrl(new URLSearchParams({ returnTo: '/a' }), '/home')).toBe('/home');
  });

  it('reads only returnUrl when both keys are present', () => {
    expect(resolveReturnUrl({ returnTo: '/legacy', returnUrl: '/new' })).toBe('/new');
    expect(resolveReturnUrl(new URLSearchParams({ returnTo: '/legacy', returnUrl: '/new' }))).toBe('/new');
  });

  it('ignores returnTo on the sign-in page route', async () => {
    const router = memoryRouter();
    await router.push('/sign-in?returnTo=%2Fa');
    const fallback = ref('/home');
    let returnUrl!: ReturnType<typeof useReturnUrl>;
    const Probe = defineComponent({
      setup() {
        returnUrl = useReturnUrl(fallback);
        return () => h('div');
      },
    });
    wrappers.push(mount(Probe, { global: { plugins: [router] } }));

    expect(returnUrl.value).toBe('/home');
    await router.push('/sign-in?returnTo=%2Fa&returnUrl=%2Fb');
    expect(returnUrl.value).toBe('/b');
  });
});

describe('route persistence restore guard', () => {
  it.each([
    ['a protocol-relative URL', '//evil.com'],
    ['an absolute URL', 'https://evil.test/a'],
    ['a path without its leading slash', 'a'],
    ['a path with a backslash', '/a\\evil'],
    ['a path with a control character', '/a\tb'],
  ])('does not restore %s', async (_name, saved) => {
    window.localStorage.setItem(Key, saved);
    const router = memoryRouter([], { storageKey: Key });

    await router.push('/');

    expect(router.currentRoute.value.fullPath).toBe('/');
  });

  it.each([
    ['a path', '/a', '/a'],
    ['a path with a query', '/b?x=1', '/b?x=1'],
  ])('restores a saved local route: %s', async (_name, saved, restored) => {
    window.localStorage.setItem(Key, saved);
    const router = memoryRouter([], { storageKey: Key });

    await router.push('/');

    expect(router.currentRoute.value.fullPath).toBe(restored);
  });
});

describe('scroll restoration', () => {
  it('is installed unless the app turns it off', () => {
    const routes = [{ path: '/', component: Page }];
    const history = RouterHistoryMode.Memory;

    expect(createAppRouter(routes, { history }).options.scrollBehavior).toBeTypeOf('function');
    expect(createAppRouter(routes, { history, restoreScroll: false }).options.scrollBehavior).toBeUndefined();
  });
});

describe('signInRedirect on a custom sign-in path', () => {
  it('does nothing on the sign-in page it is given', async () => {
    const router = memoryRouter([{ path: '/enter', component: Page }]);
    await router.push('/enter?returnUrl=%2Fp');
    const replace = vi.spyOn(router, 'replace');
    signInRedirect(router, '/enter')();
    await flushPromises();

    expect(replace).not.toHaveBeenCalled();
    expect(router.currentRoute.value.path).toBe('/enter');
    expect(router.currentRoute.value.query['returnUrl']).toBe('/p');
  });

  it('redirects from the default sign-in page when the page it is given is another', async () => {
    const router = memoryRouter([{ path: '/enter', component: Page }]);
    await router.push('/sign-in');
    signInRedirect(router, '/enter')();
    await flushPromises();

    expect(router.currentRoute.value.path).toBe('/enter');
    expect(router.currentRoute.value.query['returnUrl']).toBe('/sign-in');
  });
});
