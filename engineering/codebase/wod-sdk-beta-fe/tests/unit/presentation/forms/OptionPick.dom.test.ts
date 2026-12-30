import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type Component } from 'vue';
import {
  ListboxPicker,
  ListboxPickerItem,
  PillSelect,
  SelectPicker,
  SelectPickerContent,
  SelectPickerItem,
  SelectPickerTrigger,
} from '@src/presentation/forms';
import { settle } from '../../../support/Async';

/*
 * Picking the option that is already chosen changes no value, so no `update:modelValue` says it happened. A listbox
 * reports it as `select`, which is what the single pickers close on.
 */

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

const optionNamed = (label: string): HTMLElement =>
  [...document.querySelectorAll<HTMLElement>('[role=option]')].find((node) => node.textContent?.trim() === label)!;

const pressOnList = (key: string): boolean =>
  document
    .querySelector('[role=listbox]')!
    .dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

const activations: ReadonlyArray<[string, () => void]> = [
  ['a click', () => optionNamed('Beta').click()],
  ['Enter', () => pressOnList('Enter')],
  ['Space', () => pressOnList(' ')],
];

describe('ListboxPicker pick', () => {
  function mountList(props: Record<string, unknown> = {}): VueWrapper {
    return mount(ListboxPicker as Component, {
      props: { defaultValue: 'b', ...props },
      slots: {
        default: () => [
          h(ListboxPickerItem, { value: 'a' }, () => 'Alpha'),
          h(ListboxPickerItem, { value: 'b' }, () => 'Beta'),
          h(ListboxPickerItem, { value: 'c', isDisabled: true }, () => 'Gamma'),
        ],
      },
      attachTo: document.body,
    });
  }

  it.each(activations)(
    'reports the chosen option picked again by %s, with no value change',
    async (_name, activate) => {
      const list = mountList();
      await settle();
      activate();
      expect(list.emitted('select')).toEqual([['b']]);
      expect(list.emitted('update:modelValue')).toBeUndefined();
    },
  );

  it('reports a pick after the value it changed', async () => {
    const order: Array<string> = [];
    mountList({
      'onUpdate:modelValue': (value: string) => order.push(`value ${value}`),
      onSelect: (value: string) => order.push(`select ${value}`),
    });
    await settle();
    optionNamed('Alpha').click();
    expect(order).toEqual(['value a', 'select a']);
  });

  it('reports the toggled option of a multiple list, on and off', async () => {
    const list = mountList({ isMultiple: true, defaultValue: [] });
    await settle();
    optionNamed('Alpha').click();
    optionNamed('Alpha').click();
    expect(list.emitted('select')).toEqual([['a'], ['a']]);
    expect(list.emitted('update:modelValue')).toEqual([[['a']], [[]]]);
  });

  it('reports nothing for a disabled option or a locked list', async () => {
    const list = mountList();
    const locked = mountList({ isReadOnly: true });
    await settle();
    optionNamed('Gamma').click();
    for (const node of locked.findAll<HTMLElement>('[role=option]')) node.element.click();
    expect([list.emitted('select'), locked.emitted('select')]).toEqual([undefined, undefined]);
  });
});

describe('single pickers close on a pick of the chosen option', () => {
  it.each(activations)('SelectPicker by %s', async (_name, activate) => {
    const onUpdate = vi.fn();
    const wrapper = mount(
      {
        render: () =>
          h(SelectPicker as Component, { defaultValue: 'b', 'onUpdate:modelValue': onUpdate }, () => [
            h(SelectPickerTrigger),
            h(SelectPickerContent, null, () => [
              h(SelectPickerItem, { value: 'a', label: 'Alpha' }, () => 'Alpha'),
              h(SelectPickerItem, { value: 'b', label: 'Beta' }, () => 'Beta'),
            ]),
          ]),
      },
      { attachTo: document.body },
    );
    const trigger = wrapper.get('button[role=combobox]');
    await trigger.trigger('click');
    await settle();
    expect(trigger.attributes('aria-expanded')).toBe('true');
    activate();
    await settle();
    expect(trigger.attributes('aria-expanded')).toBe('false');
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it.each(activations)('PillSelect by %s', async (_name, activate) => {
    const wrapper = mount(PillSelect, {
      props: {
        label: 'Letter',
        defaultValue: 'b',
        options: [
          { value: 'a', label: 'Alpha' },
          { value: 'b', label: 'Beta' },
        ],
      },
      attachTo: document.body,
    });
    const trigger = wrapper.get('[data-pill-select]');
    await trigger.trigger('click');
    await settle();
    activate();
    await settle();
    expect(trigger.attributes('aria-expanded')).toBe('false');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });
});
