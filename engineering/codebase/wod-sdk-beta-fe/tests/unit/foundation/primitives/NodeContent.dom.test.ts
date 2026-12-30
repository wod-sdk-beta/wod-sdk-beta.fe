import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, shallowRef, type VNodeChild } from 'vue';
import { NodeContent } from '@src/foundation/primitives';

describe('NodeContent', () => {
  it.each<[string, VNodeChild, string]>([
    ['a string', 'Save', 'Save'],
    ['zero', 0, '0'],
    ['a vnode', h('b', 'x'), '<b>x</b>'],
    ['a list', [h('i', '1'), '2'], '<i>1</i>2'],
  ])('renders %s', (_, node, html) => {
    const wrapper = mount(defineComponent({ render: () => h('div', [h(NodeContent, { node })]) }));
    expect(wrapper.element.innerHTML.replaceAll('<!---->', '')).toBe(html);
    wrapper.unmount();
  });

  it.each<[string, Record<string, VNodeChild>]>([
    ['no node', {}],
    ['undefined', { node: undefined }],
    ['null', { node: null }],
    ['false', { node: false }],
  ])('renders nothing for %s', (_, props) => {
    const wrapper = mount(defineComponent({ render: () => h('div', [h(NodeContent, props)]) }));
    expect(wrapper.element.textContent).toBe('');
    expect(wrapper.element.childElementCount).toBe(0);
    wrapper.unmount();
  });

  it('follows the node, patching a component of the same type instead of mounting it again', async () => {
    const onSetup = vi.fn();
    const Child = defineComponent({
      props: { label: { type: String, required: true } },
      setup(props) {
        onSetup();
        return () => h('em', props.label);
      },
    });
    const node = shallowRef<VNodeChild>(h(Child, { label: 'one' }));
    const wrapper = mount(defineComponent({ render: () => h('div', [h(NodeContent, { node: node.value })]) }));

    node.value = h(Child, { label: 'two' });
    await nextTick();
    expect(wrapper.get('em').text()).toBe('two');
    expect(onSetup).toHaveBeenCalledTimes(1);

    node.value = 'plain';
    await nextTick();
    expect(wrapper.find('em').exists()).toBe(false);
    expect(wrapper.text()).toBe('plain');
    wrapper.unmount();
  });

  it('renders one vnode in two places', () => {
    const node = h('b', 'x');
    const wrapper = mount(
      defineComponent({ render: () => h('div', [h(NodeContent, { node }), h(NodeContent, { node })]) }),
    );
    expect(wrapper.findAll('b')).toHaveLength(2);
    wrapper.unmount();
  });
});
