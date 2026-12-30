import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, ref } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';

import { useRouteTextFilterAddress, useTypedSearchParams, type TypedSearchParams } from '@src/router';

const Blank = { template: '<div />' };
const cleanups: Array<() => void> = [];
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()));

async function open<T>(address: string, setup: () => T) {
  const router = createRouter({ history: createMemoryHistory(), routes: [{ path: '/list', component: Blank }] });
  await router.push(address);
  let result!: T;
  const wrapper = mount(
    defineComponent({
      setup() {
        result = setup();
        return () => null;
      },
    }),
    { global: { plugins: [router] } },
  );
  cleanups.push(() => wrapper.unmount());
  return { result, router, address: () => router.currentRoute.value.fullPath };
}

describe('useTypedSearchParams', () => {
  const params = (): TypedSearchParams<{ sort: string; view: string }> =>
    useTypedSearchParams({ sort: 'name', view: 'grid' });

  it('reads the address over the defaults and keeps every other param and the hash on a write', async () => {
    const { result, address } = await open('/list?sort=date&tab=all#top', params);
    expect(result.values.value).toEqual({ sort: 'date', view: 'grid' });

    result.setValues({ view: 'table' });
    await flushPromises();
    expect(address()).toBe('/list?sort=date&tab=all&view=table#top');
    expect(result.values.value).toEqual({ sort: 'date', view: 'table' });
  });

  it('keeps both of two writes made before the router has moved', async () => {
    const { result, address } = await open('/list', params);
    result.setValues({ sort: 'date' });
    result.setValues({ view: 'table' });
    await flushPromises();
    expect(address()).toBe('/list?sort=date&view=table');
  });

  it('starts from the address again once a write was dropped by another navigation', async () => {
    const { result, router, address } = await open('/list', params);
    result.setValues({ sort: 'date' });
    await router.push('/list?tab=all');
    result.setValues({ view: 'table' });
    await flushPromises();
    expect(address()).toBe('/list?tab=all&view=table');
  });

  it('shares one address with the filters beside it', async () => {
    const text = ref('');
    const { result, address } = await open('/list', () => {
      useRouteTextFilterAddress({ q: { state: text, unset: '' } });
      return params();
    });
    text.value = 'apple';
    result.setValues({ sort: 'date' });
    await flushPromises();
    expect(address()).toBe('/list?sort=date&q=apple');
  });
});
