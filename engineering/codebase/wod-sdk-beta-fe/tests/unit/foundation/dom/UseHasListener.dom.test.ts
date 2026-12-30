import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, getCurrentInstance, h, nextTick, ref, type ComponentInternalInstance } from 'vue';
import { useHasListener } from '@src/foundation/dom';

const Probe = defineComponent({
  name: 'Probe',
  emits: ['row-click', 'select'],
  setup() {
    const hasRowClick = useHasListener('rowClick');
    const hasKebab = useHasListener('row-click');
    const hasSelect = useHasListener('select');
    return () =>
      h('p', {
        'data-row': String(hasRowClick.value),
        'data-kebab': String(hasKebab.value),
        'data-select': String(hasSelect.value),
      });
  },
});

describe('useHasListener', () => {
  it('is true for a bound listener, whichever way the event is spelled', () => {
    const wrapper = mount(Probe, { props: { onRowClick: () => undefined } });
    expect(wrapper.attributes('data-row')).toBe('true');
    expect(wrapper.attributes('data-kebab')).toBe('true');
    expect(wrapper.attributes('data-select')).toBe('false');
  });

  it('sees a `v-on` object key as written and a `.once` listener', () => {
    expect(mount(Probe, { props: { 'onRow-click': () => undefined } }).attributes('data-row')).toBe('true');
    expect(mount(Probe, { props: { onRowClickOnce: () => undefined } }).attributes('data-row')).toBe('true');
  });

  it('is false while nothing is bound', () => {
    expect(mount(Probe).attributes('data-row')).toBe('false');
  });

  it('follows a listener the parent binds and unbinds later', async () => {
    const bound = ref(false);
    const Host = defineComponent({
      setup: () => () => h(Probe, bound.value ? { onSelect: () => undefined } : {}),
    });
    const wrapper = mount(Host);
    expect(wrapper.find('p').attributes('data-select')).toBe('false');
    bound.value = true;
    await wrapper.vm.$nextTick();
    expect(wrapper.find('p').attributes('data-select')).toBe('true');
    bound.value = false;
    await wrapper.vm.$nextTick();
    expect(wrapper.find('p').attributes('data-select')).toBe('false');
  });

  it('follows a listener that alone changes, its key staying on the vnode', async () => {
    const bound = ref(false);
    const Host = defineComponent({
      setup: () => () => h(Probe, { onSelect: bound.value ? () => undefined : undefined }),
    });
    const wrapper = mount(Host);
    bound.value = true;
    await wrapper.vm.$nextTick();
    expect(wrapper.find('p').attributes('data-select')).toBe('true');
    bound.value = false;
    await wrapper.vm.$nextTick();
    expect(wrapper.find('p').attributes('data-select')).toBe('false');
  });

  it('gives a parent one `updated` hook for all its children, and forgets those that left', async () => {
    const stored = vi.spyOn(WeakMap.prototype, 'set');
    const count = ref(100);
    let parent: ComponentInternalInstance | null = null;
    const Host = defineComponent({
      setup() {
        parent = getCurrentInstance();
        return () =>
          h(
            'div',
            Array.from({ length: count.value }, (_, index) => h(Probe, { key: index })),
          );
      },
    });
    mount(Host);
    const registries = () => stored.mock.calls.filter(([key]) => key === parent).map(([, value]) => value);
    const bumps = registries()[0] as Set<unknown> | undefined;
    expect(bumps?.size).toBe(300);

    for (const next of [0, 100, 0]) {
      count.value = next;
      await nextTick();
    }
    expect(registries()).toEqual([bumps]);
    expect(bumps?.size).toBe(0);
    expect((parent as unknown as { u: Array<unknown> }).u).toHaveLength(1);
  });

  it('re-renders no child whose answer stayed the same when its parent updates', async () => {
    const rendered = vi.fn();
    const Counted = defineComponent({
      props: { name: { type: String, required: true } },
      emits: ['select'],
      setup(props) {
        const hasSelect = useHasListener('select');
        return () => {
          rendered(props.name);
          return h('p', String(hasSelect.value));
        };
      },
    });
    const bound = ref(false);
    const tick = ref(0);
    const Host = defineComponent({
      setup: () => () =>
        h('div', { 'data-tick': tick.value }, [
          h(Counted, { name: 'bare' }),
          h(Counted, { name: 'listened', onSelect: () => undefined }),
          h(Counted, { name: 'toggled', onSelect: bound.value ? () => undefined : undefined }),
        ]),
    });
    const wrapper = mount(Host);

    rendered.mockClear();
    tick.value += 1;
    await nextTick();
    expect(wrapper.attributes('data-tick')).toBe('1');
    expect(rendered).not.toHaveBeenCalled();

    bound.value = true;
    await nextTick();
    expect(rendered.mock.calls).toEqual([['toggled']]);
  });
});
