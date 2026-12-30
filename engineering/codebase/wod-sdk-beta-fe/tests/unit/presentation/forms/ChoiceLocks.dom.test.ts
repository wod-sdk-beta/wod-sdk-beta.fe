import { describe, expect, it } from 'vitest';
import { DOMWrapper, mount, type VueWrapper } from '@vue/test-utils';
import { h, nextTick, type Component, type VNode } from 'vue';
import {
  CheckboxField,
  CheckboxGroup,
  ChoiceCard,
  Field,
  OptionTileGroupField,
  OptionTilePicker,
  RadioField,
  RadioGroup,
  TextInput,
  ToggleGroup,
  ToggleInput,
} from '@src/presentation/forms';

function mountIn(fieldProps: Record<string, unknown>, render: () => VNode): VueWrapper {
  return mount({ render: () => h(Field, { label: 'Name', ...fieldProps }, render) }, { attachTo: document.body });
}

/** Clicks an input, then changes it the way a script would, and returns whether it holds its first state. */
async function holds(input: HTMLInputElement): Promise<boolean> {
  input.click();
  await nextTick();
  if (input.checked) return false;
  input.checked = true;
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await nextTick();
  return !input.checked;
}

type GroupCase = [string, Component, (props?: Record<string, unknown>) => VNode];

const groups: ReadonlyArray<GroupCase> = [
  ['RadioGroup of RadioField', RadioGroup, (props) => h(RadioField, { value: 'a', label: 'A', ...props })],
  ['RadioGroup of ChoiceCard', RadioGroup, (props) => h(ChoiceCard, { value: 'a', label: 'A', ...props })],
  ['CheckboxGroup', CheckboxGroup, (props) => h(CheckboxField, { value: 'a', label: 'A', ...props })],
];

describe.each(groups)('the locks of a %s', (_name, group, item) => {
  it('take no pick under a read-only Field', async () => {
    const wrapper = mountIn({ isReadOnly: true }, () => h(group, null, { default: () => item() }));
    expect(await holds(wrapper.get<HTMLInputElement>('input:not([type=hidden])').element)).toBe(true);
    expect(wrapper.findComponent(group).emitted('update:modelValue')).toBeUndefined();
  });

  it.each(['isDisabled', 'isReadOnly'])('hold for an item that sets %s to false', async (lock) => {
    const wrapper = mount(group, {
      props: { [lock]: true },
      slots: { default: () => item({ [lock]: false }) },
      attachTo: document.body,
    });
    expect(await holds(wrapper.get<HTMLInputElement>('input:not([type=hidden])').element)).toBe(true);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('leave an item its own lock', async () => {
    const wrapper = mount(group, { slots: { default: () => item({ isReadOnly: true }) }, attachTo: document.body });
    expect(await holds(wrapper.get<HTMLInputElement>('input:not([type=hidden])').element)).toBe(true);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('reach a text field beside the items', () => {
    const wrapper = mount(group, {
      props: { isReadOnly: true },
      slots: { default: () => [item(), h(TextInput, { 'aria-label': 'Other' })] },
      attachTo: document.body,
    });
    expect(wrapper.get<HTMLInputElement>('[aria-label=Other]').element.readOnly).toBe(true);
  });
});

describe('a group that opens itself in a locked Field', () => {
  it.each<[string, () => VNode, string]>([
    [
      'ToggleGroup',
      () => h(ToggleGroup as Component, { isReadOnly: false, options: [{ value: 'a', label: 'A' }] }),
      'button',
    ],
    [
      'RadioGroup',
      () => h(RadioGroup, { isReadOnly: false }, () => h(RadioField, { value: 'a', label: 'A' })),
      'input[type=radio]',
    ],
    [
      'OptionTileGroupField',
      () =>
        h(OptionTileGroupField, { label: 'Tiles', isReadOnly: false }, () =>
          h(OptionTilePicker, { label: 'Wide', isSelected: false }),
        ),
      'button',
    ],
  ])('%s opens its items too', (_name, render, selector) => {
    const item = mountIn({ isReadOnly: true }, render).get(selector);
    expect(item.attributes('data-readonly')).toBeUndefined();
  });
});

describe('a read-only OptionTileGroupField', () => {
  it('locks every tile and keeps them focusable', async () => {
    const picks: Array<string> = [];
    const wrapper = mount(OptionTileGroupField, {
      props: { label: 'Tiles', isReadOnly: true },
      slots: {
        default: () => h(OptionTilePicker, { label: 'Wide', isSelected: false, onSelect: () => picks.push('wide') }),
      },
      attachTo: document.body,
    });
    const tile = wrapper.get<HTMLButtonElement>('button').element;
    tile.click();
    await nextTick();
    expect(picks).toEqual([]);
    expect(tile.disabled).toBe(false);
    expect(tile.hasAttribute('data-readonly')).toBe(true);
  });
});

describe('a read-only toggle', () => {
  it('stays in the tab order as a div and is not announced as disabled', () => {
    mount(ToggleInput, {
      props: { as: 'div', isReadOnly: true },
      slots: { default: () => 'Bold' },
      attachTo: document.body,
    });
    const button = new DOMWrapper(document.querySelector<HTMLElement>('[role=button]')!);
    expect(button.attributes('tabindex')).toBe('0');
    expect(button.attributes('aria-disabled')).toBeUndefined();
    const described = (button.attributes('aria-describedby') ?? '').split(' ').filter(Boolean);
    expect(described.map((id) => document.getElementById(id)?.textContent)).toContain('Read only');
  });

  /** The texts that describe the toggle mounted by `render`. */
  function describedBy(render: () => VNode): Array<string | null | undefined> {
    const button = mount({ render }, { attachTo: document.body }).get('button');
    const ids = (button.attributes('aria-describedby') ?? '').split(' ').filter(Boolean);
    return ids.map((id) => document.getElementById(id)?.textContent);
  }

  const bold = (props: Record<string, unknown>) => (): VNode => h(ToggleInput as Component, props, () => 'Bold');

  it.each<[string, () => VNode]>([
    ['its group', () => h(ToggleGroup as Component, { isReadOnly: true }, { default: () => bold({ value: 'b' })() })],
    ['a native `readonly`', bold({ readonly: true })],
  ])('is described as read only by %s', (_source, render) => {
    expect(describedBy(render)).toEqual(['Read only']);
  });

  it.each(['isDisabled', 'isLoading', 'disabled'])('leaves the description out while `%s` blocks it', (block) => {
    expect(describedBy(bold({ isReadOnly: true, [block]: true }))).toEqual([]);
  });
});
