import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type Component } from 'vue';
import { Equality } from '@src/foundation/collections';
import {
  SelectPicker,
  SelectPickerContent,
  SelectPickerItem,
  SelectPickerTrigger,
  SelectPickerValue,
} from '@src/presentation/forms/selectPicker';
import { optionsOf } from '@src/presentation/forms/PickerOption';
import { ariaViolations } from '../../../support/AriaValidity';
import { settle } from '../../../support/Async';

/* The option shapes of `SelectPicker.spec.md` § Options, one block per example there. */

const Status = { Open: 'open', Closed: 'closed' } as const;
type Status = (typeof Status)[keyof typeof Status];
const StatusLabels: Record<Status, string> = { open: 'Open', closed: 'Closed' };

interface User {
  readonly id: number;
  readonly name: string;
}
const users: ReadonlyArray<User> = [
  { id: 7, name: 'Aziza' },
  { id: 9, name: 'Bekzod' },
];

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

const show = (props: Record<string, unknown>, slots: Record<string, unknown> = {}): VueWrapper =>
  mount(SelectPicker as Component, { props: { 'aria-label': 'Pick', ...props }, slots, attachTo: document.body });

const trigger = (): HTMLButtonElement => document.querySelector<HTMLButtonElement>('button[role=combobox]')!;
const list = (): HTMLElement => document.querySelector<HTMLElement>('[role=listbox]')!;
const rows = (): Array<HTMLElement> => [...document.querySelectorAll<HTMLElement>('[role=option]')];
const texts = (nodes: ReadonlyArray<Element>): Array<string> => nodes.map((node) => node.textContent?.trim() ?? '');
const selected = (): Array<string> => texts(rows().filter((row) => row.getAttribute('aria-selected') === 'true'));
const shown = (): string => trigger().textContent?.trim() ?? '';

async function open(): Promise<void> {
  trigger().click();
  await settle();
}

async function press(target: Element, key: string): Promise<void> {
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  await settle();
}

describe('objects with an id', () => {
  it('keeps the id in the model', async () => {
    const wrapper = show({ options: users.map(({ id, name }) => ({ value: id, label: name })), modelValue: 9 });
    expect(shown()).toBe('Bekzod');
    await open();
    rows()[0]!.click();
    expect(wrapper.emitted('update:modelValue')).toEqual([[7]]);
  });

  it('keeps the object in the model, compared and submitted by its id', async () => {
    const wrapper = mount(
      {
        render: () =>
          h('form', [
            h(SelectPicker as Component, {
              options: users.map((user) => ({ value: user, label: user.name })),
              modelValue: { id: 9, name: 'Stale name' },
              isEqual: Equality.byKey((user: User) => user.id),
              serializeValue: (user: User) => String(user.id),
              name: 'owner',
            }),
          ]),
      },
      { attachTo: document.body },
    );
    expect(shown()).toBe('Bekzod');
    expect(new FormData(wrapper.get('form').element as HTMLFormElement).get('owner')).toBe('9');
    await open();
    expect(selected()).toEqual(['Bekzod']);
  });
});

describe('a nullable value', () => {
  it('shows the placeholder for `null`, and offers a way back only while it is clearable', async () => {
    const wrapper = show({ options: optionsOf(StatusLabels), modelValue: null, placeholder: 'No status' });
    expect(shown()).toBe('No status');
    await wrapper.setProps({ modelValue: Status.Open });
    expect(document.querySelector('[aria-label="Clear selection"]')).toBeNull();
    await wrapper.setProps({ isClearable: true });
    document.querySelector<HTMLElement>('[aria-label="Clear selection"]')!.click();
    expect(wrapper.emitted('update:modelValue')).toEqual([[null]]);
  });
});

describe('an "All" row', () => {
  const withAll = [{ value: null, label: 'All statuses' }, ...optionsOf(StatusLabels)];

  it('labels and marks a row whose value is `null`, and picks it back', async () => {
    const wrapper = show({ options: withAll, modelValue: null, placeholder: 'Unused' });
    expect(shown()).toBe('All statuses');
    await open();
    expect(selected()).toEqual(['All statuses']);
    expect(document.getElementById(list().getAttribute('aria-activedescendant')!)?.textContent).toContain('All');
    rows()[1]!.click();
    await wrapper.setProps({ modelValue: Status.Open });
    await settle();
    await open();
    rows()[0]!.click();
    expect(wrapper.emitted('update:modelValue')).toEqual([['open'], [null]]);
  });

  it('submits an empty string and shows no clear button while it is picked', () => {
    const wrapper = mount(
      {
        render: () =>
          h('form', [
            h(SelectPicker as Component, { options: withAll, modelValue: null, isClearable: true, name: 'status' }),
          ]),
      },
      { attachTo: document.body },
    );
    expect(new FormData(wrapper.get('form').element as HTMLFormElement).get('status')).toBe('');
    expect(document.querySelector('[aria-label="Clear selection"]')).toBeNull();
  });

  it('never hands `null` to a comparer that reads its values', async () => {
    const wrapper = show({
      options: [{ value: null, label: 'Anyone' }, ...users.map((user) => ({ value: user, label: user.name }))],
      modelValue: { id: 9, name: '' },
      isEqual: (left: User, right: User) => left.id === right.id,
    });
    expect(shown()).toBe('Bekzod');
    await open();
    expect(selected()).toEqual(['Bekzod']);
    await wrapper.setProps({ modelValue: null });
    expect(shown()).toBe('Anyone');
    expect(selected()).toEqual(['Anyone']);
  });

  it('takes a slotted row with the value `null` too', async () => {
    show(
      { modelValue: null },
      {
        default: () => [
          h(SelectPickerTrigger),
          h(SelectPickerContent, null, () => h(SelectPickerItem, { value: null, label: 'Everything' })),
        ],
      },
    );
    await settle();
    expect(shown()).toBe('Everything');
  });
});

describe('a disabled option', () => {
  it('stays in the list, and no pointer, key or typing picks it', async () => {
    const wrapper = show({
      options: optionsOf(StatusLabels).map((option) => ({ ...option, isDisabled: option.value === Status.Closed })),
      defaultValue: Status.Open,
    });
    await press(trigger(), 'c');
    await open();
    expect(texts(rows())).toEqual(['Open', 'Closed']);
    rows()[1]!.click();
    await press(list(), 'End');
    await press(list(), 'Enter');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });
});

describe('options that arrive later', () => {
  const late = users.map(({ id, name }) => ({ value: id, label: name }));

  it('never shows the raw value of a picked option while its options are on their way', async () => {
    const wrapper = show({ options: [], modelValue: 9, isLoading: true, loadingLabel: 'Loading people…' });
    expect(texts([trigger().firstElementChild!])).toEqual(['Loading people…']);
    expect(trigger().disabled).toBe(true);
    await wrapper.setProps({ options: late, isLoading: false });
    expect(shown()).toBe('Bekzod');
    expect(trigger().disabled).toBe(false);
  });

  it('keeps the placeholder while it loads with nothing picked, and a label it already knows', async () => {
    const wrapper = show({ options: [], modelValue: null, isLoading: true, placeholder: 'Anyone' });
    expect(texts([trigger().firstElementChild!])).toEqual(['Anyone']);
    await wrapper.setProps({ options: late, modelValue: 7 });
    expect(texts([trigger().firstElementChild!])).toEqual(['Aziza']);
  });

  it('marks the picked row in a panel that was open before its options came', async () => {
    const wrapper = show({ options: [], modelValue: 9 });
    await open();
    await wrapper.setProps({ options: late });
    await settle();
    expect(selected()).toEqual(['Bekzod']);
    expect(document.getElementById(list().getAttribute('aria-activedescendant')!)?.textContent).toContain('Bekzod');
  });
});

describe('a label that is not a string', () => {
  it('shows a number, zero too', async () => {
    show({ options: [0, 25, 50].map((size) => ({ value: size, label: size })), modelValue: 0 });
    expect(shown()).toBe('0');
    await press(trigger(), '2');
    await open();
    expect(texts(rows())).toEqual(['0', '25', '50']);
  });

  it('takes an empty label of the value part as none, for the picked text and for the placeholder', async () => {
    const value = () => h(SelectPickerValue, { label: '', placeholder: 'Any' });
    const wrapper = show(
      { options: [{ value: 'a', label: 'Alpha' }], modelValue: 'a' },
      { default: () => [h(SelectPickerTrigger, null, value)] },
    );
    expect(shown()).toBe('Alpha');
    await wrapper.setProps({ modelValue: null });
    expect(shown()).toBe('Any');
  });

  it('draws richer content through the slots, over a text the search and the name still use', async () => {
    show(
      { options: [{ value: 'red', label: 'Red', hex: '#f00' }], modelValue: 'red' },
      {
        default: () => [
          h(SelectPickerTrigger, null, () => h(SelectPickerValue, null, () => h('i', { 'data-swatch': 'red' }))),
          h(SelectPickerContent, null, {
            option: ({ option }: { option: { label: string } }) => h('b', option.label),
          }),
        ],
      },
    );
    expect(trigger().querySelector('[data-swatch=red]')).not.toBeNull();
    await open();
    expect(rows()[0]!.querySelector('b')?.textContent).toBe('Red');
  });
});

describe('type-to-select', () => {
  const places = [
    { value: 'a', label: 'Andijon' },
    { value: 'e', label: 'École' },
    { value: 'q', label: 'Oqtosh' },
    { value: 'o', label: 'O‘zbekiston' },
  ];

  it.each([
    ['e', 'e'],
    ['é', 'e'],
    ["o'z", 'o'],
    ['oq', 'q'],
  ])('finds a label by "%s", whatever its accents and apostrophes, closed and open', async (typed, value) => {
    const wrapper = show({ options: places });
    for (const key of typed) await press(trigger(), key);
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([value]);
    await wrapper.setProps({ modelValue: null });
    await open();
    for (const key of typed) await press(list(), key);
    const row = document.getElementById(list().getAttribute('aria-activedescendant')!);
    expect(row?.textContent?.trim()).toBe(places.find((place) => place.value === value)!.label);
  });
});

describe('an apostrophe in type-to-select', () => {
  const apostrophe = (init: KeyboardEventInit = {}): boolean => {
    const event = new KeyboardEvent('keydown', { key: "'", bubbles: true, cancelable: true, ...init });
    trigger().dispatchEvent(event);
    return event.defaultPrevented;
  };

  it('is kept from the browser, which may search the page with it, unless the control is locked or it is a shortcut', async () => {
    const wrapper = show({ options: optionsOf(StatusLabels) });
    expect(apostrophe()).toBe(true);
    expect(apostrophe({ ctrlKey: true })).toBe(false);
    await wrapper.setProps({ isReadOnly: true });
    expect(apostrophe()).toBe(false);
  });
});

describe('the open list', () => {
  const planets = [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta', searchText: 'zeta beta' },
  ];

  it('moves to the row whose search text starts with the typed letters', async () => {
    show({ options: planets });
    await open();
    await press(list(), 'z');
    expect(document.getElementById(list().getAttribute('aria-activedescendant')!)?.textContent).toContain('Beta');
  });

  it('leaves the text selection of the search box to the box', async () => {
    show({ options: planets, isSearchable: true });
    await open();
    const box = document.querySelector<HTMLInputElement>('[role=dialog] input')!;
    const active = box.getAttribute('aria-activedescendant');
    const event = new KeyboardEvent('keydown', { key: 'End', shiftKey: true, bubbles: true, cancelable: true });
    box.dispatchEvent(event);
    await settle();
    expect(event.defaultPrevented).toBe(false);
    expect(box.getAttribute('aria-activedescendant')).toBe(active);
  });

  it('leaves the Enter that confirms a conversion to the IME, as Safari sends it', async () => {
    const wrapper = show({ options: planets, isSearchable: true });
    await open();
    document
      .querySelector('[role=dialog] input')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', keyCode: 229, bubbles: true, cancelable: true }));
    await settle();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it.each([
    ['on the root', { 'aria-label': 'Planet' }, {}],
    ['on the trigger', { 'aria-label': undefined }, { 'aria-label': 'Planet' }],
  ])('names the panel and its list after a name set %s', async (_place, rootAttrs, triggerAttrs) => {
    show(
      { options: planets, isSearchable: true, ...rootAttrs },
      { default: () => [h(SelectPickerTrigger, triggerAttrs), h(SelectPickerContent)] },
    );
    await open();
    expect(list().getAttribute('aria-label')).toBe('Planet');
    expect(document.querySelector('[role=dialog]')!.getAttribute('aria-label')).toBe('Planet');
    expect(await ariaViolations(document.body)).toEqual([]);
  });

  it('says that the options are loading in a row, so the list holds nothing but rows', async () => {
    show({ options: [], isLoading: true, open: true, loadingLabel: 'Loading planets…' });
    await settle();
    expect(texts(rows())).toEqual(['Loading planets…']);
    expect(rows()[0]!.getAttribute('aria-disabled')).toBe('true');
    expect(await ariaViolations(list())).toEqual([]);
  });
});
