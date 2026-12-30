import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref, shallowRef } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import { useRouteFilterAddress, useRouteTextFilterAddress } from '@src/router';
import { useFilterAddress, useTextFilterAddress, type AddressRouter, type FilterAddress } from '@src/router/hooks';

const wrappers: Array<VueWrapper> = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  window.history.replaceState(null, '', '/');
});

/** Runs a composable in a component's setup and returns the component. */
function hold(setup: () => void, plugins: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(
    defineComponent({
      setup() {
        setup();
        return () => h('div');
      },
    }),
    plugins,
  );
  wrappers.push(wrapper);
  return wrapper;
}

type Query = Record<string, string | null | Array<string | null>>;

/** A router over plain state, open on `list`; `go` opens an address as a link or Back would. */
function routerOn(query: Query, hash = '') {
  const pages = { list: {}, item: {} };
  const currentRoute = shallowRef({ query, hash, matched: [{}, pages.list] });
  const replace = vi.fn(async (to: { query: Query; hash?: string }) => {
    currentRoute.value = { ...currentRoute.value, query: to.query, hash: to.hash ?? '' };
  });
  return {
    router: { currentRoute, replace } satisfies AddressRouter,
    replace,
    query: () => currentRoute.value.query,
    async go(next: Query, page: keyof typeof pages = 'list') {
      currentRoute.value = { query: next, hash: '', matched: [{}, pages[page]] };
      await flushPromises();
    },
  };
}

/** A page's kinds, held as a list, with what the binding told it. */
function kindsOf(initial: Array<string> = []) {
  const kinds = ref(initial);
  const onFollowed = vi.fn();
  const filters: FilterAddress = {
    keys: ['kind'],
    write: () => ({ kind: kinds.value }),
    read: (query) => (kinds.value = [...(query.kind ?? [])]),
    onFollowed,
  };
  return { kinds, onFollowed, filters };
}

describe('filters in the address of a router', () => {
  it('takes what the address names, and writes a choice beside every other key', async () => {
    const { router, query, replace } = routerOn({ kind: ['a', 'b'], tab: 'all', debug: null }, '#top');
    const { kinds, onFollowed, filters } = kindsOf();
    hold(() => useFilterAddress(filters, { router }));
    expect(kinds.value).toEqual(['a', 'b']);

    kinds.value = ['c'];
    await flushPromises();
    expect(query()).toEqual({ kind: ['c'], tab: 'all', debug: null });
    expect(replace).toHaveBeenLastCalledWith({ query: query(), hash: '#top' });

    kinds.value = [];
    await flushPromises();
    expect(query()).toEqual({ tab: 'all', debug: null });
    expect(onFollowed).not.toHaveBeenCalled();
  });

  it('writes the filters held when the address names none', () => {
    const { router, query } = routerOn({ tab: 'all' });
    hold(() => useFilterAddress(kindsOf(['a']).filters, { router }));
    expect(query()).toEqual({ tab: 'all', kind: ['a'] });
  });

  it('follows Back and links, and leaves an address that says the same in another order', async () => {
    const { router, go, replace } = routerOn({});
    const { kinds, onFollowed, filters } = kindsOf();
    hold(() => useFilterAddress(filters, { router }));
    await go({ kind: ['a', 'b'] });
    expect(kinds.value).toEqual(['a', 'b']);
    expect(onFollowed).toHaveBeenCalledOnce();

    await go({ kind: ['b', 'a'] });
    expect(kinds.value).toEqual(['a', 'b']);
    await go({});
    expect(kinds.value).toEqual([]);
    expect(onFollowed).toHaveBeenCalledTimes(2);
    expect(replace).not.toHaveBeenCalled();
  });

  it('neither follows nor writes another page’s address, and brings its filters back to its own', async () => {
    const { router, go, query, replace } = routerOn({ kind: 'a' });
    const { kinds, filters } = kindsOf();
    hold(() => useFilterAddress(filters, { router }));
    await go({ kind: 'z' }, 'item');
    kinds.value = ['b'];
    await flushPromises();
    expect(replace).not.toHaveBeenCalled();

    await go({});
    expect(kinds.value).toEqual(['b']);
    expect(query()).toEqual({ kind: ['b'] });
  });

  it('holds still while its page says the address is not the filters’ own', async () => {
    const { router, go, query } = routerOn({ kind: 'a' });
    const { kinds, onFollowed, filters } = kindsOf();
    const isActive = ref(true);
    hold(() => useFilterAddress({ ...filters, isActive: () => isActive.value }, { router }));
    isActive.value = false;
    await go({ kind: 'z' });
    expect(kinds.value).toEqual(['a']);

    // An address that names other filters by then is a link's, so it wins.
    isActive.value = true;
    await flushPromises();
    expect(kinds.value).toEqual(['z']);
    expect(onFollowed).toHaveBeenCalledOnce();
    expect(query()).toEqual({ kind: 'z' });
  });

  it('takes no address that is not the filters’ own on setup, and reads it once it is', async () => {
    const { router, query, replace } = routerOn({ kind: 'z' });
    const { kinds, onFollowed, filters } = kindsOf(['a']);
    const isActive = ref(false);
    hold(() => useFilterAddress({ ...filters, isActive: () => isActive.value }, { router }));
    expect(kinds.value).toEqual(['a']);

    isActive.value = true;
    await flushPromises();
    expect(kinds.value).toEqual(['z']);
    expect(onFollowed).not.toHaveBeenCalled();
    expect(query()).toEqual({ kind: 'z' });
    expect(replace).not.toHaveBeenCalled();
  });

  it('writes two sets of filters changed together into one address', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/list', component: { template: '<div />' } }],
    });
    await router.push('/list?tab=all');
    const [kind, owner] = [ref(''), ref('')];
    hold(
      () => {
        useRouteTextFilterAddress({ kind: { state: kind, unset: '' } });
        useRouteTextFilterAddress({ owner: { state: owner, unset: '' } });
      },
      { global: { plugins: [router] } },
    );
    kind.value = 'a';
    owner.value = 'bob';
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ tab: 'all', kind: 'a', owner: 'bob' });
    expect([kind.value, owner.value]).toEqual(['a', 'bob']);
  });

  it('takes its keys along on leaving only when asked to, and only from its own page', async () => {
    const leave = async (isClearedOnLeave: boolean, page: 'list' | 'item') => {
      const { router, go, query } = routerOn({ kind: 'a', tab: 'all' });
      const wrapper = hold(() => useFilterAddress(kindsOf().filters, { router, isClearedOnLeave }));
      if (page === 'item') await go({ kind: 'a', tab: 'all' }, page);
      wrapper.unmount();
      wrappers.pop();
      return query();
    };
    expect(await leave(true, 'list')).toEqual({ tab: 'all' });
    expect(await leave(false, 'list')).toEqual({ kind: 'a', tab: 'all' });
    expect(await leave(true, 'item')).toEqual({ kind: 'a', tab: 'all' });
  });
});

describe('filters in the window’s own address', () => {
  it('takes them, writes beside every other key, and follows Back', async () => {
    window.history.replaceState(null, '', '/list?kind=a&debug&tab=all#top');
    const { kinds, onFollowed, filters } = kindsOf();
    hold(() => useFilterAddress(filters));
    expect(kinds.value).toEqual(['a']);

    kinds.value = ['b', 'c'];
    await flushPromises();
    expect(window.location.href).toMatch(/\/list\?debug=&tab=all&kind=b&kind=c#top$/);

    // Back changes the address, then tells of it.
    window.history.replaceState(null, '', '/list?kind=a');
    window.dispatchEvent(new PopStateEvent('popstate'));
    await flushPromises();
    expect(kinds.value).toEqual(['a']);
    expect(onFollowed).toHaveBeenCalledOnce();
  });

  it('stops following once its component is gone', async () => {
    const { kinds, filters } = kindsOf();
    hold(() => useFilterAddress(filters)).unmount();
    wrappers.pop();
    window.history.replaceState(null, '', '/list?kind=a');
    window.dispatchEvent(new PopStateEvent('popstate'));
    await flushPromises();
    expect(kinds.value).toEqual([]);
  });
});

describe('filters of one text each', () => {
  it('trims a text, leaves out one that is not set and reads a value it does not know as not set', async () => {
    const { router, go, query } = routerOn({ view: 'map', q: 'show' });
    const text = ref('');
    const view = ref('list');
    hold(() =>
      useTextFilterAddress(
        { q: { state: text, unset: '' }, view: { state: view, unset: 'list', choices: ['list', 'map'] } },
        { router },
      ),
    );
    expect([text.value, view.value]).toEqual(['show', 'map']);

    text.value = '  fair ';
    view.value = 'list';
    await flushPromises();
    expect(query()).toEqual({ q: 'fair' });

    await go({ q: 'fair', view: 'grid' });
    expect(view.value).toBe('list');

    await go({ q: '  ' });
    expect(text.value).toBe('');
  });
});

describe('filters bound to the app router', () => {
  async function appRouter(address: string) {
    const page = { render: () => null };
    const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/list', component: page }] });
    await router.push(address);
    await router.isReady();
    return router;
  }

  it('reads and writes the query of the router the app installed', async () => {
    const router = await appRouter('/list?kind=a&tab=all');
    const { kinds, filters } = kindsOf();
    hold(() => useRouteFilterAddress(filters), { global: { plugins: [router] } });
    expect(kinds.value).toEqual(['a']);

    kinds.value = ['b'];
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({ kind: ['b'], tab: 'all' });
  });

  it('binds text filters the same way and clears them on leaving when asked', async () => {
    const router = await appRouter('/list?q=fair');
    const search = ref('');
    const wrapper = hold(
      () => useRouteTextFilterAddress({ q: { state: search, unset: '' } }, { isClearedOnLeave: true }),
      { global: { plugins: [router] } },
    );
    expect(search.value).toBe('fair');

    wrapper.unmount();
    wrappers.pop();
    await flushPromises();
    expect(router.currentRoute.value.query).toEqual({});
  });
});
