import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, ref } from 'vue';
import { renderToString } from 'vue/server-renderer';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useMediaQuery } from '@src/foundation/device';

const Query = '(min-width: 768px)';

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Stubs `matchMedia` so every query answers `matches`. */
function answer(matches: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches, addEventListener: () => {}, removeEventListener: () => {} })),
  );
}

describe('useMediaQuery', () => {
  it.each([true, false])('renders the initial value first and reads the browser on mount: %s', async (matches) => {
    answer(matches);
    const seen: Array<boolean> = [];
    const wrapper = mount(
      defineComponent({
        setup() {
          const query = useMediaQuery(Query);
          seen.push(query.value);
          return () => h('span', String(query.value));
        },
      }),
    );
    expect(seen).toEqual([false]);
    await nextTick();
    expect(wrapper.text()).toBe(String(matches));
    wrapper.unmount();
  });

  it('starts from `initialValue` and lets mount replace it', async () => {
    answer(false);
    const wrapper = mount(
      defineComponent({
        setup() {
          const query = useMediaQuery(Query, { initialValue: true });
          return () => h('span', String(query.value));
        },
      }),
    );
    expect(wrapper.text()).toBe('true');
    await nextTick();
    expect(wrapper.text()).toBe('false');
    wrapper.unmount();
  });

  it('does not subscribe before mount when the query changes in setup', () => {
    answer(true);
    const query = ref(Query);
    const wrapper = mount(
      defineComponent({
        setup() {
          useMediaQuery(query);
          query.value = '(min-width: 1024px)';
          return () => null;
        },
      }),
    );
    expect(window.matchMedia).toHaveBeenCalledTimes(1);
    expect(window.matchMedia).toHaveBeenCalledWith('(min-width: 1024px)');
    wrapper.unmount();
  });

  it('holds false without a window', async () => {
    answer(true);
    vi.stubGlobal('window', undefined);
    const html = await renderToString(
      h(
        defineComponent({
          setup() {
            const query = useMediaQuery(Query);
            return () => h('span', String(query.value));
          },
        }),
      ),
    );
    expect(html).toBe('<span>false</span>');
  });
});
