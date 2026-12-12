import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, ref } from 'vue';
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
});
