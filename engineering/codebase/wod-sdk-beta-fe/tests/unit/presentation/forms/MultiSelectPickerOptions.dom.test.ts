import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type Component } from 'vue';
import { Field } from '@src/presentation/forms/field';
import {
  MultiSelectPicker,
  MultiSelectPickerContent,
  MultiSelectPickerItem,
  MultiSelectPickerTrigger,
} from '@src/presentation/forms/multiSelectPicker';
import { settle } from '../../../support/Async';

const options = [
  { value: 1, label: 'Ångström', searchText: 'angstrom unit' },
  { value: 2, label: 'Beta' },
  { value: 3, label: 'Gamma', isDisabled: true },
];

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

const show = (props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}): VueWrapper =>
  mount(MultiSelectPicker as Component, {
    props: { options, 'aria-label': 'Units', ...props },
    slots,
    attachTo: document.body,
  });

const trigger = (): HTMLButtonElement => document.querySelector<HTMLButtonElement>('button[role=combobox]')!;
const rows = (): Array<HTMLElement> => [...document.querySelectorAll<HTMLElement>('[role=option]')];
const texts = (): Array<string> => rows().map((row) => row.textContent?.trim() ?? '');

async function open(): Promise<void> {
  trigger().click();
  await settle();
}

describe('MultiSelectPicker drawn from its options', () => {
  it('toggles rows, keeps the panel open, and labels the tags', async () => {
    const wrapper = show({ placeholder: 'No units' });
    expect(trigger().textContent).toContain('No units');
    await open();
    expect(texts()).toEqual(['Ångström', 'Beta', 'Gamma']);
    for (const index of [0, 1, 2]) {
      rows()[index]!.click();
      await settle();
    }
    expect(wrapper.emitted('update:modelValue')).toEqual([[[1]], [[1, 2]]]);
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(document.querySelector('[aria-label="Remove Ångström"]')).not.toBeNull();
  });

  it('searches by the search text, and says when nothing matches', async () => {
    show({ isSearchable: true });
    await open();
    const input = document.querySelector<HTMLInputElement>('[role=dialog] input')!;
    input.value = 'ANGSTROM';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(texts()).toEqual(['Ångström']);
    input.value = 'zzz';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(texts()).toEqual(['No results']);
  });

  it('draws the option slot, and sends its attributes to the closed control', async () => {
    show(
      { id: 'units', class: 'max-w-40', size: 'sm', maxVisible: 1, defaultValue: [1, 2] },
      {
        option: ({ option }: { option: { label: string } }) => `* ${option.label}`,
      },
    );
    expect(trigger().id).toBe('units');
    expect(trigger().className).toContain('max-w-40');
    expect(trigger().className).toContain('min-h-8');
    expect(trigger().textContent).toContain('+1');
    await open();
    expect(texts()[1]).toBe('* Beta');
  });

  it('takes its name and its required state from its field', () => {
    mount(
      {
        render: () =>
          h(Field, { label: 'Units', isRequired: true }, () => h(MultiSelectPicker as Component, { options })),
      },
      {
        attachTo: document.body,
      },
    );
    expect(trigger().getAttribute('aria-labelledby')).toBe(document.querySelector('label')!.id);
    expect(trigger().getAttribute('aria-required')).toBe('true');
  });

  it('names the panel and its list after the field', async () => {
    mount(
      { render: () => h(Field, { label: 'Units' }, () => h(MultiSelectPicker as Component, { options })) },
      { attachTo: document.body },
    );
    await open();
    const label = document.querySelector('label')!.id;
    for (const part of ['[role=dialog]', '[role=listbox]'])
      expect(document.querySelector(part)!.getAttribute('aria-labelledby')).toBe(label);
  });

  it('compares and submits object values', async () => {
    const wrapper = mount(
      {
        render: () =>
          h('form', [
            h(MultiSelectPicker as Component, {
              options: [{ value: { id: 7 }, label: 'Seven' }],
              modelValue: [{ id: 7 }],
              isEqual: (left: { id: number }, right: { id: number }) => left.id === right.id,
              serializeValue: (value: { id: number }) => String(value.id),
              name: 'unit',
            }),
          ]),
      },
      { attachTo: document.body },
    );
    expect(trigger().textContent).toContain('Seven');
    expect(new FormData(wrapper.get('form').element as HTMLFormElement).getAll('unit')).toEqual(['7']);
  });
});

describe('MultiSelectPicker with rows of its own', () => {
  it('removes a tag through its button, and the last one with Backspace', async () => {
    const wrapper = show(
      { options: undefined, defaultValue: ['a', 'b'] },
      {
        default: () => [
          h(MultiSelectPickerTrigger),
          h(MultiSelectPickerContent, null, () =>
            ['a', 'b'].map((value) => h(MultiSelectPickerItem, { key: value, value, label: value.toUpperCase() })),
          ),
        ],
      },
    );
    await settle();
    expect(trigger().getAttribute('aria-label')).toBe('Units');
    document.querySelector<HTMLElement>('[aria-label="Remove A"]')!.click();
    trigger().dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true }));
    await settle();
    expect(wrapper.emitted('update:modelValue')).toEqual([[['b']], [[]]]);
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });
});
