import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import {
  AccordionGroup,
  AccordionGroupContent,
  AccordionGroupItem,
  AccordionGroupTrigger,
} from '@src/presentation/display';
import { settle } from '../../../support/Async';

const items = () =>
  ['a', 'b'].map((value) =>
    h(AccordionGroupItem, { key: value, value }, () => [
      h(AccordionGroupTrigger, null, () => value),
      h(AccordionGroupContent, { class: 'body' }, () => h('input', { 'aria-label': value })),
    ]),
  );

function mountGroup(props: Record<string, unknown>) {
  return mount(AccordionGroup, { props, slots: { default: items }, attachTo: document.body });
}

describe('AccordionGroup', () => {
  it('pairs each header with its panel', async () => {
    const wrapper = mountGroup({ defaultValue: 'a' });
    await settle();
    const header = wrapper.get('button');
    const panel = wrapper.get('[role=region]');
    expect(header.attributes('aria-controls')).toBe(panel.attributes('id'));
    expect(panel.attributes('aria-labelledby')).toBe(header.attributes('id'));
    expect(panel.classes()).toContain('body');
  });

  it('takes a closing panel out of the tab order and the accessibility tree at once', async () => {
    const wrapper = mountGroup({ defaultValue: 'a', isCollapsible: true });
    await settle();
    const panel = wrapper.get('[role=region]');
    expect(panel.attributes('inert')).toBeUndefined();
    await wrapper.get('button').trigger('click');
    await nextTick();
    expect(panel.element.isConnected).toBe(true);
    expect(panel.attributes('inert')).toBeDefined();
    expect(panel.attributes('aria-hidden')).toBe('true');
  });

  it('keeps the open panel open on a second press unless isCollapsible, and lets a disabled group rest', async () => {
    const wrapper = mountGroup({ defaultValue: 'a' });
    await wrapper.get('button').trigger('click');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    await wrapper.setProps({ isDisabled: true });
    expect(wrapper.findAll('button').every((header) => header.attributes('disabled') !== undefined)).toBe(true);
    await wrapper.findAll('button')[1]!.trigger('click');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('keeps several panels open under isMultiple and reports the open list', async () => {
    const wrapper = mountGroup({ isMultiple: true });
    const [first, second] = wrapper.findAll('button');
    await first!.trigger('click');
    await second!.trigger('click');
    expect([first!.attributes('aria-expanded'), second!.attributes('aria-expanded')]).toEqual(['true', 'true']);
    await first!.trigger('click');
    expect(wrapper.emitted('update:modelValue')).toEqual([[['a']], [['a', 'b']], [['b']]]);
  });
});
