import { describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { Field } from '@src/presentation/forms/field';
import type { PickerOptionNode } from '@src/presentation/forms';
import { TreeSelectPicker } from '@src/presentation/forms/treeSelectPicker';
import { settle } from '../../../support/Async';

const places: ReadonlyArray<PickerOptionNode> = [
  {
    value: 'europe',
    label: 'Europe',
    children: [
      {
        value: 'france',
        label: 'France',
        children: [
          { value: 'paris', label: 'Paris' },
          { value: 'lyon', label: 'Lyon' },
        ],
      },
      { value: 'spain', label: 'Spain', children: [{ value: 'madrid', label: 'Madrid' }] },
    ],
  },
  { value: 'tokyo', label: 'Tokyo', isDisabled: true },
];

function mountPicker(props: Record<string, unknown> = {}): VueWrapper {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
  const wrapper = mount(TreeSelectPicker, {
    props: { options: places, ...props },
    attrs: { 'aria-label': 'City' },
    attachTo: document.body,
  });
  return wrapper;
}

function row(label: string): HTMLElement | undefined {
  return [...document.querySelectorAll<HTMLElement>('[role=treeitem]')].find(
    (node) => node.textContent?.trim() === label,
  );
}

describe('TreeSelectPicker', () => {
  it('shows the preset leaf, opens on its branch and picks another leaf', async () => {
    const wrapper = mountPicker({ defaultValue: 'paris', showPath: true });
    const trigger = wrapper.get('[aria-label="City"]');
    expect(trigger.text()).toBe('Europe / France / Paris');
    await trigger.trigger('click');
    await settle();
    expect(row('Paris')?.getAttribute('aria-selected')).toBe('true');
    expect(row('France')?.getAttribute('aria-expanded')).toBe('true');
    expect(row('Madrid')).toBeUndefined();
    row('Lyon')!.click();
    await settle();
    expect(wrapper.emitted('update:modelValue')).toEqual([['lyon']]);
    expect(trigger.attributes('aria-expanded')).toBe('false');
    expect(trigger.text()).toBe('Europe / France / Lyon');
  });

  it('expands branches without picking them and skips disabled leaves', async () => {
    const wrapper = mountPicker();
    expect(wrapper.get('[aria-label="City"]').text()).toBe('Pick an item');
    await wrapper.get('[aria-label="City"]').trigger('click');
    await settle();
    row('Europe')!.click();
    await settle();
    row('Spain')!.click();
    await settle();
    expect(row('Madrid')).toBeDefined();
    row('Tokyo')!.click();
    await settle();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('ships the leaf value and keeps a read-only trigger focusable but inert', async () => {
    const named = mountPicker({ defaultValue: 'madrid', name: 'city' });
    expect(named.get<HTMLInputElement>('input[name=city]').element.value).toBe('madrid');
    expect(named.get('[aria-label="City"]').text()).toBe('Madrid');
    const locked = mountPicker({ isReadOnly: true });
    const trigger = locked.get<HTMLButtonElement>('[aria-label="City"]');
    expect(trigger.element.disabled).toBe(false);
    // A button has no `aria-readonly`: the state is the trigger's accessible description.
    expect(trigger.attributes('aria-readonly')).toBeUndefined();
    expect(document.getElementById(trigger.attributes('aria-describedby') ?? '')?.textContent).toBe('Read only');
    await trigger.trigger('click');
    expect(trigger.attributes('aria-expanded')).toBe('false');
    expect(mountPicker({ isDisabled: true }).get<HTMLButtonElement>('[aria-label="City"]').element.disabled).toBe(true);
  });

  it('names its panel and its tree after the field', async () => {
    vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
    const wrapper = mount(
      { render: () => h(Field, { label: 'City' }, () => h(TreeSelectPicker, { options: places })) },
      { attachTo: document.body },
    );
    wrapper.get('button').element.click();
    await settle();
    const names = ['[role=dialog]', '[role=tree]'].map((part) =>
      document.querySelector(part)!.getAttribute('aria-labelledby'),
    );
    expect(names).toEqual([wrapper.get('label').attributes('id'), wrapper.get('label').attributes('id')]);
  });
});
