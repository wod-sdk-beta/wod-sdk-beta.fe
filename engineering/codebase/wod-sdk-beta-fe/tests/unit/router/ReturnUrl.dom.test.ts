import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';

import {
  buildSignInLocation,
  createAppRouter,
  requireAuth,
  resolveReturnUrl,
  RouterHistoryMode,
  signInRedirect,
  useReturnUrl,
} from '@src/router';

const Page = defineComponent({ render: () => null });
const wrappers: Array<ReturnType<typeof mount>> = [];

afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount());
});

function memoryRouter(routes: Parameters<typeof createAppRouter>[0] = []) {
  return createAppRouter(
    [
      { path: '/sign-in', component: Page },
      { path: '/docs/:id', component: Page },
      { path: '/p', component: Page },
      ...routes,
    ],
    { history: RouterHistoryMode.Memory, scrollRestoration: false },
  );
}

describe('buildSignInLocation', () => {
  it('keeps the hash', () => {
    expect(buildSignInLocation('/sign-in', '/a?b=1#c')).toBe('/sign-in?returnUrl=%2Fa%3Fb%3D1%23c');
  });

  it('keeps the path, search and hash of a full URL and drops its origin', () => {
    expect(buildSignInLocation('/sign-in', 'https://app.test/a?b=1#c')).toBe('/sign-in?returnUrl=%2Fa%3Fb%3D1%23c');
  });
});

describe('signInRedirect', () => {
  it('replaces the route with the page, hash included', async () => {
    const router = memoryRouter();
    await router.push('/docs/1?tab=x#sec');
    const replace = vi.spyOn(router, 'replace');
    signInRedirect(router)();
    await flushPromises();

    // The router re-serializes `fullPath` (it decodes `%2F`), so the encoded target is read off `replace`.
    expect(replace).toHaveBeenCalledExactlyOnceWith('/sign-in?returnUrl=%2Fdocs%2F1%3Ftab%3Dx%23sec');
    expect(router.currentRoute.value.path).toBe('/sign-in');
    expect(router.currentRoute.value.query['returnUrl']).toBe('/docs/1?tab=x#sec');
  });

  it('goes to the sign-in path it is given', async () => {
    const router = memoryRouter([{ path: '/enter', component: Page }]);
    await router.push('/p');
    signInRedirect(router, '/enter')();
    await flushPromises();

    expect(router.currentRoute.value.path).toBe('/enter');
    expect(router.currentRoute.value.query['returnUrl']).toBe('/p');
  });

  it('does nothing on the sign-in page', async () => {
    const router = memoryRouter();
    await router.push('/sign-in?returnUrl=%2Fp');
    const replace = vi.spyOn(router, 'replace');
    signInRedirect(router)();
    await flushPromises();

    expect(replace).not.toHaveBeenCalled();
    expect(router.currentRoute.value.query['returnUrl']).toBe('/p');
  });
});

describe('resolveReturnUrl', () => {
  it('reads returnUrl and refuses unsafe targets', () => {
    expect(resolveReturnUrl('?returnUrl=%2Fa')).toBe('/a');
    expect(resolveReturnUrl('?returnUrl=%2F%2Fevil')).toBe('/');
    expect(resolveReturnUrl('?returnTo=%2Fa')).toBe('/');
  });

  it('keeps the search and the hash of a safe target', () => {
    expect(resolveReturnUrl('?returnUrl=%2Fa%3Fb%3D1%23c')).toBe('/a?b=1#c');
  });

  it('refuses the targets the shared rule refuses', () => {
    for (const unsafe of ['https://evil.test', '%2F%5Cevil', '%2Fa%09b', '%2Fa%7F', 'a']) {
      expect(resolveReturnUrl(`?returnUrl=${unsafe}`, '/home')).toBe('/home');
    }
  });

  it('reads a URLSearchParams and a parsed query, first value of a repeated one', () => {
    expect(resolveReturnUrl(new URLSearchParams({ returnUrl: '/a#c' }))).toBe('/a#c');
    expect(resolveReturnUrl({ returnUrl: '/b' })).toBe('/b');
    expect(resolveReturnUrl({ returnUrl: ['/c', '/d'] })).toBe('/c');
    expect(resolveReturnUrl({ returnUrl: null })).toBe('/');
    expect(resolveReturnUrl({}, '/home')).toBe('/home');
  });
});

describe('useReturnUrl', () => {
  it('tracks the route query', async () => {
    const router = memoryRouter();
    await router.push('/sign-in?returnUrl=%2Fa');
    const fallback = ref('/home');
    let returnUrl!: ReturnType<typeof useReturnUrl>;
    const Probe = defineComponent({
      setup() {
        returnUrl = useReturnUrl(fallback);
        return () => h('div');
      },
    });
    wrappers.push(mount(Probe, { global: { plugins: [router] } }));

    expect(returnUrl.value).toBe('/a');
    await router.push('/sign-in?returnUrl=%2Fb%3Fc%3D1%23d');
    expect(returnUrl.value).toBe('/b?c=1#d');
    await router.push('/sign-in?returnUrl=%2F%2Fevil');
    expect(returnUrl.value).toBe('/home');
    fallback.value = '/start';
    await router.push('/sign-in');
    expect(returnUrl.value).toBe('/start');
  });
});

describe('requireAuth', () => {
  it('sends the anonymous to /sign-in by default', async () => {
    const router = memoryRouter([
      { path: '/private', component: Page, guard: requireAuth({ isAuthenticated: () => false }) },
    ]);
    await router.push('/private?x=1#top');

    expect(router.currentRoute.value.path).toBe('/sign-in');
    expect(router.currentRoute.value.query['returnUrl']).toBe('/private?x=1#top');
  });

  it('sends the anonymous to the sign-in path it is given', async () => {
    const router = memoryRouter([
      { path: '/enter', component: Page },
      { path: '/private', component: Page, guard: requireAuth({ isAuthenticated: () => false }, '/enter') },
    ]);
    await router.push('/private');

    expect(router.currentRoute.value.path).toBe('/enter');
    expect(router.currentRoute.value.query['returnUrl']).toBe('/private');
  });

  it('lets a signed-in session through', async () => {
    const router = memoryRouter([
      { path: '/private', component: Page, guard: requireAuth({ isAuthenticated: () => true }) },
    ]);
    await router.push('/private');

    expect(router.currentRoute.value.path).toBe('/private');
  });
});
