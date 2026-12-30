import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, ref, type Component } from 'vue';
import { Field } from '@src/presentation/forms/field';
import {
  SelectPicker,
  SelectPickerContent,
  SelectPickerItem,
  SelectPickerTrigger,
} from '@src/presentation/forms/selectPicker';
import { optionsOf } from '@src/presentation/forms/PickerOption';
import { settle } from '../../../support/Async';

const Status = { Open: 'open', Paused: 'paused', Closed: 'closed' } as const;
type Status = (typeof Status)[keyof typeof Status];

const StatusLabels: Record<Status, string> = { open: 'Open', paused: 'En pausé', closed: 'Closed' };
const statuses = optionsOf(StatusLabels);

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

const show = (props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}): VueWrapper =>
  mount(SelectPicker as Component, {
    props: { options: statuses, 'aria-label': 'Status', ...props },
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

async function search(text: string): Promise<void> {
  const input = document.querySelector<HTMLInputElement>('[role=dialog] input')!;
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await settle();
}

const keydown = (target: Element, key: string): boolean =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

describe('optionsOf', () => {
  it('lists an enum in the order of its label record', () => {
    expect(statuses).toEqual([
      { value: 'open', label: 'Open' },
      { value: 'paused', label: 'En pausé' },
      { value: 'closed', label: 'Closed' },
    ]);
  });

  it('keeps what a display record says beside the label', () => {
    expect(optionsOf({ a: { label: 'A', description: 'First' }, b: { label: 'B', isDisabled: true } })).toEqual([
      { value: 'a', label: 'A', description: 'First' },
      { value: 'b', label: 'B', isDisabled: true },
    ]);
  });
});

describe('SelectPicker drawn from its options', () => {
  it('draws the closed control and the rows, and picks one', async () => {
    const wrapper = show({ placeholder: 'Any status' });
    expect(trigger().textContent).toContain('Any status');
    await open();
    expect(texts()).toEqual(['Open', 'En pausé', 'Closed']);
    rows()[1]!.click();
    await settle();
    expect(wrapper.emitted('update:modelValue')).toEqual([['paused']]);
    expect(trigger().textContent).toContain('En pausé');
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
  });

  it('sends its attributes to the closed control and its name to the panel', async () => {
    show({ id: 'status', class: 'max-w-40', 'data-testid': 'status-picker', size: 'sm', width: 120 });
    expect(trigger().getAttribute('aria-label')).toBe('Status');
    expect(trigger().id).toBe('status');
    expect(trigger().dataset.testid).toBe('status-picker');
    expect(trigger().className).toContain('max-w-40');
    expect(trigger().parentElement!.style.width).toBe('120px');
    await open();
    expect(document.querySelector('[role=dialog]')!.getAttribute('aria-label')).toBe('Status');
  });

  it('takes its name, id and flags from its field', () => {
    mount(
      { render: () => h(Field, { label: 'Status', isRequired: true }, () => h(SelectPicker, { options: statuses })) },
      { attachTo: document.body },
    );
    const label = document.querySelector('label')!;
    expect(trigger().getAttribute('aria-labelledby')).toBe(label.id);
    expect(label.htmlFor).toBe(trigger().id);
    expect(trigger().getAttribute('aria-required')).toBe('true');
  });

  it('keeps the id and the messages of its field on the closed control while the search box is open', async () => {
    mount(
      {
        render: () =>
          h(Field, { label: 'Status', helper: 'One of three' }, () =>
            h(SelectPicker, { options: statuses, isSearchable: true }),
          ),
      },
      { attachTo: document.body },
    );
    await open();
    const box = document.querySelector('[role=dialog] input')!;
    expect(box.id).not.toBe(trigger().id);
    expect(box.getAttribute('aria-describedby')).toBeNull();
    expect(document.querySelectorAll(`#${trigger().id}`)).toHaveLength(1);
  });

  it('shows an icon, a description and a disabled state', async () => {
    const wrapper = show({
      options: [
        { value: 1, label: 'Plain' },
        { value: 2, label: 'Rich', description: 'Two lines', isDisabled: true },
      ],
    });
    await open();
    expect(texts()[1]).toBe('RichTwo lines');
    expect(rows()[1]!.getAttribute('aria-disabled')).toBe('true');
    rows()[1]!.click();
    await settle();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('gives the caller its own option in the option slot', async () => {
    show(
      { options: [{ value: 'a', label: 'Alpha', count: 3 }] },
      { option: ({ option }: { option: { label: string; count: number } }) => `${option.label} · ${option.count}` },
    );
    await open();
    expect(texts()).toEqual(['Alpha · 3']);
  });

  it('searches by label and by search text, whatever the accents', async () => {
    show({ isSearchable: true, options: [...statuses, { value: 'x', label: 'Archived', searchText: 'cold storage' }] });
    await open();
    await search('PAUSE');
    expect(texts()).toEqual(['En pausé']);
    await search('storage');
    expect(texts()).toEqual(['Archived']);
    await search('nothing like it');
    expect(texts()).toEqual(['No results']);
  });

  it('picks with the arrows and Enter from the search box', async () => {
    const wrapper = show({ isSearchable: true });
    await open();
    const input = document.querySelector<HTMLInputElement>('[role=dialog] input')!;
    keydown(input, 'ArrowDown');
    await settle();
    const active = input.getAttribute('aria-activedescendant');
    expect(document.getElementById(active!)?.getAttribute('role')).toBe('option');
    keydown(input, 'Enter');
    await settle();
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1);
  });

  it('picks by typing on the closed control', async () => {
    const wrapper = show();
    keydown(trigger(), 'c');
    await settle();
    expect(wrapper.emitted('update:modelValue')).toEqual([['closed']]);
  });

  it('follows options that change under the value', async () => {
    const wrapper = show({ modelValue: 'closed' });
    expect(trigger().textContent).toContain('Closed');
    await wrapper.setProps({ options: optionsOf({ open: 'Otwarte', closed: 'Zamknięte' }) });
    expect(trigger().textContent).toContain('Zamknięte');
  });

  it('keeps the label of a picked option that left the list, and shows a value it never knew as it is', async () => {
    const wrapper = show({ modelValue: 'closed' });
    await wrapper.setProps({ options: optionsOf({ open: 'Open' }) });
    expect(trigger().textContent).toContain('Closed');
    await wrapper.setProps({ modelValue: 'unknown' });
    expect(trigger().textContent).toContain('unknown');
  });

  it('empties through its clear button and gives the focus back to the control', async () => {
    const wrapper = show({ defaultValue: 'open', isClearable: true, clearLabel: 'Any status', placeholder: 'Any' });
    const clear = document.querySelector<HTMLElement>('button[aria-label="Any status"]')!;
    clear.focus();
    clear.click();
    await settle();
    expect(wrapper.emitted('update:modelValue')).toEqual([[null]]);
    expect(trigger().textContent).toContain('Any');
    expect(document.activeElement).toBe(trigger());
    expect(document.querySelector('button[aria-label="Any status"]')).toBeNull();
  });
});

describe('SelectPicker parts over the same options', () => {
  it('draws the options in a styled panel with no rows of its own', async () => {
    show(
      {},
      {
        default: () => [
          h(SelectPickerTrigger, { class: 'min-w-0' }),
          h(SelectPickerContent, { class: 'w-80', isSearchable: true }),
        ],
      },
    );
    await open();
    expect(texts()).toEqual(['Open', 'En pausé', 'Closed']);
    expect(document.querySelector('[role=dialog]')!.className).toContain('w-80');
  });

  it('names a slotted control after the root when the control has no name of its own', () => {
    show({}, { default: () => [h(SelectPickerTrigger), h(SelectPickerContent)] });
    expect(trigger().getAttribute('aria-label')).toBe('Status');
  });

  it('labels the picked row before the list ever opens', async () => {
    show(
      { options: undefined, modelValue: 'b' },
      {
        default: () => [
          h(SelectPickerTrigger),
          h(SelectPickerContent, null, () => h(SelectPickerItem, { value: 'b', label: 'Beta' })),
        ],
      },
    );
    await settle();
    expect(trigger().textContent).toContain('Beta');
  });
});

describe('SelectPicker rows with object values', () => {
  const byId = (left: { id: number }, right: { id: number }): boolean => left.id === right.id;

  it.each([
    ['compared by id', byId, 'Second'],
    ['compared by identity', undefined, '[object Object]'],
  ])('settles while every render writes the values anew, %s', async (_name, isEqual, expected) => {
    show(
      { options: undefined, modelValue: { id: 2 }, isEqual },
      {
        default: () => [
          h(SelectPickerTrigger),
          h(SelectPickerContent, null, () => [
            h(SelectPickerItem, { value: { id: 1 }, label: 'First' }),
            h(SelectPickerItem, { value: { id: 2 }, label: 'Second' }),
          ]),
        ],
      },
    );
    await settle();
    expect(trigger().textContent).toContain(expected);
    await open();
    expect(texts()).toEqual(['First', 'Second']);
  });
});

describe('SelectPicker in a form', () => {
  it('submits an empty string for no value, and returns to its default on a reset', async () => {
    const value = ref<Status | null>(Status.Open);
    const Owner = defineComponent({
      setup: () => () =>
        h('form', [
          h(SelectPicker as Component, {
            options: statuses,
            modelValue: value.value,
            defaultValue: Status.Open,
            'onUpdate:modelValue': (next: Status | null) => (value.value = next),
            isClearable: true,
            name: 'status',
          }),
        ]),
    });
    const form = mount(Owner, { attachTo: document.body }).get('form').element as HTMLFormElement;
    expect(new FormData(form).get('status')).toBe('open');
    value.value = null;
    await settle();
    expect(new FormData(form).get('status')).toBe('');
    form.reset();
    await settle();
    expect(value.value).toBe('open');
  });
});
