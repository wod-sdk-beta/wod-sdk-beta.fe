import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, shallowRef, type Component } from 'vue';
import { AnchoredPositioner } from '@src/foundation/primitives';
import {
  ComboboxPicker,
  ComboboxPickerContent,
  ComboboxPickerInput,
  ComboboxPickerItem,
} from '@src/presentation/forms/comboboxPicker';
import { Field } from '@src/presentation/forms/field';
import { ListboxPickerEmpty, ListboxPickerGroup, ListboxPickerSeparator } from '@src/presentation/forms/listboxPicker';
import { ariaViolations } from '../../../support/AriaValidity';
import { settle } from '../../../support/Async';

const cities = [
  { value: 'tas', label: 'Tashkent' },
  { value: 'sam', label: 'Samarkand' },
  { value: 'zrh', label: 'Zürich', isDisabled: true },
];

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

const show = (props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}): VueWrapper =>
  mount(ComboboxPicker as Component, {
    props: { options: cities, 'aria-label': 'City', ...props },
    slots,
    attachTo: document.body,
  });

const box = (): HTMLInputElement => document.querySelector<HTMLInputElement>('input[role=combobox]')!;
const rows = (): Array<HTMLElement> => [...document.querySelectorAll<HTMLElement>('[role=option]')];
const texts = (): Array<string> => rows().map((row) => row.textContent?.trim() ?? '');
const active = (): string | undefined =>
  document.getElementById(box().getAttribute('aria-activedescendant') ?? '')?.textContent?.trim();

async function type(text: string): Promise<void> {
  box().value = text;
  box().dispatchEvent(new Event('input', { bubbles: true }));
  await settle();
}

async function press(key: string): Promise<void> {
  box().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  await settle();
}

describe('ComboboxPicker drawn from its options', () => {
  it('narrows its rows as the reader types, whatever the accents, and picks the highlighted one', async () => {
    const wrapper = show({ placeholder: 'Any city' });
    expect(box().placeholder).toBe('Any city');
    box().focus();
    await settle();
    expect(texts()).toEqual(['Tashkent', 'Samarkand', 'Zürich']);
    await type('zur');
    expect(texts()).toEqual(['Zürich']);
    await type('nowhere');
    expect(texts()).toEqual(['No results']);
    await type('SAM');
    await press('Enter');
    expect(wrapper.emitted('update:modelValue')).toEqual([['sam']]);
    expect(box().value).toBe('Samarkand');
    expect(box().getAttribute('aria-expanded')).toBe('false');
  });

  it('starts with the picked label, and lists every row again on the next opening', async () => {
    show({ modelValue: 'sam' });
    expect(box().value).toBe('Samarkand');
    box().focus();
    await settle();
    expect(texts()).toHaveLength(3);
    expect(box().selectionEnd).toBe('Samarkand'.length);
  });

  it('returns to the picked label when a search ends without a pick', async () => {
    const wrapper = show({ modelValue: 'sam' });
    await type('tash');
    await press('Escape');
    expect(box().value).toBe('Samarkand');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('picks nothing once the box is emptied', async () => {
    const wrapper = show({ defaultValue: 'sam' });
    await type('');
    await press('Tab');
    expect(wrapper.emitted('update:modelValue')).toEqual([[null]]);
    expect(box().value).toBe('');
  });

  it('follows a value and options that change from outside', async () => {
    const wrapper = show({ modelValue: 'sam' });
    await wrapper.setProps({ modelValue: 'tas' });
    expect(box().value).toBe('Tashkent');
    await wrapper.setProps({ options: [{ value: 'tas', label: 'Toshkent' }] });
    expect(box().value).toBe('Toshkent');
  });

  it('draws the option slot and sends its attributes to the box', async () => {
    show(
      { id: 'city', class: 'max-w-40', size: 'sm', defaultOpen: true },
      {
        option: ({ option }: { option: { label: string } }) => `* ${option.label}`,
      },
    );
    await settle();
    expect(box().id).toBe('city');
    expect(box().getAttribute('aria-label')).toBe('City');
    expect(box().className).toContain('max-w-40');
    expect(texts()[0]).toBe('* Tashkent');
  });

  it('never picks a disabled row', async () => {
    const wrapper = show({ defaultOpen: true });
    await settle();
    rows()[2]!.click();
    await settle();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('starts at the picked row, so opening the panel and pressing Enter keeps the value', async () => {
    const wrapper = show({ modelValue: 'sam' });
    box().focus();
    await settle();
    expect(active()).toBe('Samarkand');
    await press('Enter');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    expect(box().value).toBe('Samarkand');
  });

  it('highlights the first match of a search, also while it still holds the picked row', async () => {
    show({ modelValue: 'sam' });
    await type('a');
    expect(texts()).toEqual(['Tashkent', 'Samarkand']);
    expect(active()).toBe('Tashkent');
  });

  it('highlights the first row in sight after a search is taken back', async () => {
    show();
    await type('sam');
    expect(active()).toBe('Samarkand');
    await type('');
    expect(active()).toBe('Tashkent');
  });

  it('shows the label and every row once the options of its value arrive in an open panel', async () => {
    const wrapper = show({ modelValue: 'sam', options: [] });
    box().focus();
    await settle();
    await wrapper.setProps({ options: cities });
    await settle();
    expect(box().value).toBe('Samarkand');
    expect(texts()).toHaveLength(3);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it.each(['isDisabled', 'isReadOnly'])(
    'shows the label of its value once the options arrive under %s',
    async (lock) => {
      const wrapper = show({ modelValue: 'sam', options: [], [lock]: true });
      await wrapper.setProps({ options: cities });
      expect(box().value).toBe('Samarkand');
    },
  );

  it('keeps what the reader types while the options arrive', async () => {
    const wrapper = show({ modelValue: 'sam', options: [] });
    await type('tash');
    await wrapper.setProps({ options: cities });
    await settle();
    expect(box().value).toBe('tash');
    expect(texts()).toEqual(['Tashkent']);
  });

  it('leaves the text selection of the box, and the Enter of an IME, alone', async () => {
    const wrapper = show({ defaultOpen: true });
    await settle();
    const before = active();
    const selectAll = new KeyboardEvent('keydown', { key: 'End', shiftKey: true, bubbles: true, cancelable: true });
    box().dispatchEvent(selectAll);
    box().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true, cancelable: true }));
    await settle();
    expect(selectAll.defaultPrevented).toBe(false);
    expect(active()).toBe(before);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('opens on the side the root asks for', async () => {
    const wrapper = show({ placement: 'top', defaultOpen: true });
    await settle();
    expect(wrapper.getComponent(AnchoredPositioner).props('placement')).toBe('top');
  });

  it('submits its value and returns to the start on a reset', async () => {
    const wrapper = mount(
      {
        render: () =>
          h('form', [h(ComboboxPicker as Component, { options: cities, defaultValue: 'tas', name: 'city' })]),
      },
      { attachTo: document.body },
    );
    const form = wrapper.get('form').element as HTMLFormElement;
    await type('sam');
    await press('Enter');
    expect(new FormData(form).get('city')).toBe('sam');
    form.reset();
    await settle();
    expect(new FormData(form).get('city')).toBe('tas');
    expect(box().value).toBe('Tashkent');
  });

  it('resets to the label its value has now, not the one it had at setup', async () => {
    const options = shallowRef<typeof cities>([]);
    const wrapper = mount(
      { render: () => h('form', [h(ComboboxPicker as Component, { options: options.value, defaultValue: 'sam' })]) },
      { attachTo: document.body },
    );
    const form = wrapper.get('form').element as HTMLFormElement;
    for (const label of ['Samarkand', 'Samarqand']) {
      options.value = [{ value: 'sam', label }];
      await settle();
      form.reset();
      await settle();
      expect(box().value).toBe(label);
    }
  });

  it('resets to the default text its caller named', async () => {
    const wrapper = mount(
      {
        render: () =>
          h('form', [
            h(ComboboxPicker as Component, { options: cities, defaultValue: 'tas', defaultInputValue: 'ta' }),
          ]),
      },
      { attachTo: document.body },
    );
    await type('sam');
    await press('Escape');
    expect(box().value).toBe('Tashkent');
    (wrapper.get('form').element as HTMLFormElement).reset();
    await settle();
    expect(box().value).toBe('ta');
  });

  it('keeps the label it last saw once the options no longer hold the value', async () => {
    const wrapper = show({ modelValue: 'sam' });
    await wrapper.setProps({ options: [{ value: 'tas', label: 'Tashkent' }] });
    expect(box().value).toBe('Samarkand');
    await wrapper.setProps({ options: [] });
    expect(box().value).toBe('Samarkand');
  });

  it.each([
    ['its options', {}],
    ['parts', { default: () => [h(ComboboxPickerInput)] }],
  ])('names a box of %s with an id of its own by the label of its field', (_shape, slots) => {
    mount(
      {
        render: () =>
          h(Field, { label: 'City' }, () => h(ComboboxPicker as Component, { options: cities, id: 'own' }, slots)),
      },
      { attachTo: document.body },
    );
    expect(box().id).toBe('own');
    expect(box().getAttribute('aria-labelledby')).toBe(document.querySelector('label')!.id);
  });

  it('keeps the name its box part is given over the label of the field', () => {
    const parts = { default: () => [h(ComboboxPickerInput, { 'aria-label': 'Town' })] };
    mount(
      { render: () => h(Field, { label: 'City' }, () => h(ComboboxPicker as Component, { id: 'own' }, parts)) },
      { attachTo: document.body },
    );
    expect(box().getAttribute('aria-labelledby')).toBeNull();
    expect(box().getAttribute('aria-label')).toBe('Town');
  });

  it('takes its id and its flags from its field', () => {
    mount(
      {
        render: () =>
          h(Field, { label: 'City', isRequired: true }, () => h(ComboboxPicker as Component, { options: cities })),
      },
      { attachTo: document.body },
    );
    expect(document.querySelector('label')!.htmlFor).toBe(box().id);
    expect(box().getAttribute('aria-required')).toBe('true');
  });
});

describe('ComboboxPicker with rows of its own', () => {
  it('takes the listbox parts for its groups, rules and empty text, and its name from its own box', async () => {
    show(
      { options: undefined, 'aria-label': undefined, defaultOpen: true },
      {
        default: () => [
          h(ComboboxPickerInput, { 'aria-label': 'Fruit' }),
          h(ComboboxPickerContent, null, () => [
            h(ListboxPickerGroup, { label: 'Citrus' }, () => h(ComboboxPickerItem, { value: 'Lemon' })),
            h(ListboxPickerSeparator),
            h(ListboxPickerEmpty, null, () => 'Nothing else'),
          ]),
        ],
      },
    );
    await settle();
    const list = document.querySelector('[role=listbox]')!;
    expect(list.getAttribute('aria-label')).toBe('Fruit');
    expect(texts()).toEqual(['Lemon', 'Nothing else']);
    expect(active()).toBe('Lemon');
    expect(await ariaViolations(list)).toEqual([]);
  });

  it('passes the aria-labelledby of the root on to the box part', () => {
    show(
      { options: undefined, 'aria-label': undefined, 'aria-labelledby': 'heading' },
      { default: () => [h(ComboboxPickerInput)] },
    );
    expect(box().getAttribute('aria-labelledby')).toBe('heading');
  });

  it('keeps the typed text as free text beside a value', async () => {
    const wrapper = show(
      { options: undefined },
      {
        default: () => [
          h(ComboboxPickerInput),
          h(ComboboxPickerContent, null, () => h(ComboboxPickerItem, { value: 'x', label: 'Suggested' })),
        ],
      },
    );
    await type('Anything');
    await press('Escape');
    expect(box().value).toBe('Anything');
    expect(wrapper.emitted('update:inputValue')).toEqual([['Anything']]);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
    await press('Escape');
    expect(box().value).toBe('');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });
});
