import { afterEach, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h } from 'vue';
import { RouterView, type RouteLocationNormalized } from 'vue-router';
import { createAppRouter } from '@src/router';
import { createScrollRestoration } from '@src/router/adapters/vueRouter/ScrollRestoration';
import { AppShell, AppShellMain } from '@src/presentation/layout';
import '@src/index.css';

let wrapper: VueWrapper | null = null;
afterEach(() => {
  vi.restoreAllMocks();
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

const Tall = (name: string) =>
  defineComponent({
    name,
    setup: () => () =>
      h('div', { style: 'height: 4000px; flex-shrink: 0', 'data-page': name }, [
        name,
        h('h2', { id: `${name}-deep`, style: 'margin-top: 2000px' }, 'Deep'),
      ]),
  });

/** A page whose sections are the fragment targets: ids a link names, one non-ASCII and one holding a percent sign. */
const FragmentPage = defineComponent({
  name: 'FragmentPage',
  setup: () => () =>
    h('div', { style: 'height: 4000px; flex-shrink: 0', 'data-page': 'P' }, [
      h('section', { id: 'pricing', style: 'margin-top: 1500px' }, 'Pricing'),
      h('section', { id: 'caf\u00e9', style: 'margin-top: 800px' }, 'Cafe'),
      h('section', { id: '100%', style: 'margin-top: 600px' }, 'Percent'),
    ]),
});

/** Lets vue-router run its scroll behavior, which it calls a tick after the navigation settles. */
const frames = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

async function mountShell(scroll: 'region' | 'document') {
  const router = createAppRouter(
    [
      { path: '/a', component: Tall('A') },
      { path: '/b', component: Tall('B') },
      { path: '/p', component: FragmentPage },
    ],
    { history: 'memory' },
  );
  await router.push('/a');
  await router.isReady();
  wrapper = mount(
    defineComponent({ setup: () => () => h(AppShell, { scroll }, () => h(AppShellMain, null, () => h(RouterView))) }),
    { global: { plugins: [router] }, attachTo: document.body },
  );
  await expect.poll(() => document.querySelector('[data-page=A]') !== null).toBe(true);
  return router;
}

it('keeps the region scroller when a navigation changes only the query or hash', async () => {
  const router = await mountShell('region');
  const main = document.querySelector<HTMLElement>('[data-scroll-region]')!;
  main.scrollTop = 900;
  await expect.poll(() => Math.round(main.scrollTop)).toBe(900);

  // A page writing its scroll offset or filters to the address must not lose its place.
  await router.replace({ path: '/a', query: { scroll: '900' } });
  await router.push({ path: '/a', query: { scroll: '900', q: 'shoes' } });
  await frames();
  expect(Math.round(main.scrollTop)).toBe(900);

  // A newly named hash still scrolls to its target; the same hash with a new query stays put.
  const deep = document.getElementById('A-deep')!;
  await router.push({ path: '/a', query: { q: 'shoes' }, hash: '#A-deep' });
  await expect
    .poll(() => Math.abs(Math.round(deep.getBoundingClientRect().top - main.getBoundingClientRect().top)))
    .toBeLessThanOrEqual(1);
  main.scrollTop = 500;
  await expect.poll(() => Math.round(main.scrollTop)).toBe(500);
  await router.replace({ path: '/a', query: { q: 'boots' }, hash: '#A-deep' });
  await frames();
  expect(Math.round(main.scrollTop)).toBe(500);

  await router.push('/b');
  await expect.poll(() => document.querySelector('[data-page=B]') !== null).toBe(true);
  await expect.poll(() => Math.round(main.scrollTop)).toBe(0);
});

it('resets the region scroller on a navigation to another path and restores it on back', async () => {
  const router = await mountShell('region');
  const main = document.querySelector<HTMLElement>('[data-scroll-region]')!;
  expect(main.tagName).toBe('MAIN');
  main.scrollTop = 800;
  await expect.poll(() => Math.round(main.scrollTop)).toBe(800);

  await router.push('/b');
  await expect.poll(() => document.querySelector('[data-page=B]') !== null).toBe(true);
  await expect.poll(() => Math.round(main.scrollTop)).toBe(0);

  main.scrollTop = 300;
  router.back();
  await expect.poll(() => document.querySelector('[data-page=A]') !== null).toBe(true);
  await expect.poll(() => Math.round(main.scrollTop)).toBe(800);

  router.forward();
  await expect.poll(() => document.querySelector('[data-page=B]') !== null).toBe(true);
  await expect.poll(() => Math.round(main.scrollTop)).toBe(300);
});

it('leaves a document shell unmarked', async () => {
  await mountShell('document');
  expect(document.querySelector('[data-scroll-region]')).toBeNull();
});

/** The bare route fields `scrollBehavior` reads, so a case can hand it a hash exactly as written. */
const route = (path: string, hash = ''): RouteLocationNormalized =>
  ({ path, hash, fullPath: `${path}${hash}`, matched: [{}] }) as unknown as RouteLocationNormalized;

const top = (element: HTMLElement) => Math.abs(Math.round(element.getBoundingClientRect().top));

/** Starts on `/a` scrolled down the window and listens for what a bad hash would raise. */
async function mountScrolledDocument() {
  const router = await mountShell('document');
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const error = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  const failures: Array<unknown> = [];
  router.onError((failure) => failures.push(failure));
  window.scrollTo(0, 600);
  await expect.poll(() => Math.round(window.scrollY)).toBe(600);
  return { router, warn, error, failures };
}

it('a fragment that names an element id scrolls to that element', async () => {
  const { router, warn } = await mountScrolledDocument();
  await router.push('/p#pricing');
  const pricing = document.getElementById('pricing')!;
  await expect.poll(() => top(pricing)).toBeLessThanOrEqual(1);
  expect(warn).not.toHaveBeenCalled();

  // The policy hands vue-router the element itself, never a selector string it would have to parse.
  const policy = createScrollRestoration().scrollBehavior;
  expect(await policy(route('/p', '#pricing'), route('/a'), null)).toEqual({ el: pricing });
  expect(await policy(route('/p', '#pricing'), route('/p', '#other'), null)).toEqual({ el: pricing });
});

it('a fragment that is not a valid selector does not warn or throw and keeps the default scroll', async () => {
  const { router, warn, error, failures } = await mountScrolledDocument();
  await router.push('/p#token=abc%2Bdef/x==');
  await frames();
  expect(warn).not.toHaveBeenCalled();
  expect(error).not.toHaveBeenCalled();
  expect(failures).toEqual([]);
  await expect.poll(() => Math.round(window.scrollY)).toBe(0);

  const policy = createScrollRestoration().scrollBehavior;
  const hash = '#token=abc%2Bdef/x==';
  expect(await policy(route('/p', hash), route('/a'), null)).toEqual({ left: 0, top: 0 });
  // On the same page the offsets stay where they are, as for a hash that is not new.
  expect(await policy(route('/p', hash), route('/p'), null)).toBe(false);
});

it('a fragment whose decoded text names an id scrolls to it', async () => {
  const { router, warn } = await mountScrolledDocument();
  await router.push('/p#caf%C3%A9');
  const cafe = document.getElementById('caf\u00e9')!;
  await expect.poll(() => top(cafe)).toBeLessThanOrEqual(1);
  expect(warn).not.toHaveBeenCalled();

  // vue-router hands the policy the hash already decoded, so the policy matches it against the ids as it is.
  const policy = createScrollRestoration().scrollBehavior;
  expect(await policy(route('/p', '#café'), route('/a'), null)).toEqual({ el: cafe });
});

it('a fragment whose decoded text holds a percent sign scrolls to that id', async () => {
  const { router, warn } = await mountScrolledDocument();
  // `%25` is one percent sign: vue-router decodes it once to `#100%`, which a second decode would reject as malformed.
  await router.push('/p#100%25');
  const percent = document.getElementById('100%')!;
  await expect.poll(() => top(percent)).toBeLessThanOrEqual(1);
  // In development vue-router itself logs `Error decoding "#100%"` when it re-resolves the location; the policy adds
  // no selector warning of its own.
  expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('selector'));

  const policy = createScrollRestoration().scrollBehavior;
  expect(await policy(route('/p', '#100%'), route('/a'), null)).toEqual({ el: percent });
});

it('a fragment naming no element falls back to the saved or top position', async () => {
  const { router, warn } = await mountScrolledDocument();
  await router.push('/p#missing');
  await frames();
  expect(warn).not.toHaveBeenCalled();
  await expect.poll(() => Math.round(window.scrollY)).toBe(0);

  const policy = createScrollRestoration().scrollBehavior;
  expect(await policy(route('/p', '#missing'), route('/a'), { left: 0, top: 321 })).toEqual({ left: 0, top: 321 });
  expect(await policy(route('/p', '#missing'), route('/a'), null)).toEqual({ left: 0, top: 0 });
  expect(await policy(route('/p', '#missing'), route('/p'), null)).toBe(false);
});

it('a fragment with a malformed percent sequence is ignored instead of throwing', async () => {
  await mountShell('document');
  const policy = createScrollRestoration().scrollBehavior;
  await expect(Promise.resolve().then(() => policy(route('/p', '#100%'), route('/a'), null))).resolves.toEqual({
    left: 0,
    top: 0,
  });
  await expect(Promise.resolve().then(() => policy(route('/p', '#100%'), route('/p'), null))).resolves.toBe(false);
});
