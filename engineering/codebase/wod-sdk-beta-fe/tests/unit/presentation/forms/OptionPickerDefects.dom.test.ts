import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type Component, type VNodeChild } from 'vue';
import { LocaleProvider } from '@src/foundation/i18n';
import {
  ComboboxPicker,
  ComboboxPickerContent,
  ComboboxPickerInput,
  ComboboxPickerItem,
} from '@src/presentation/forms/comboboxPicker';
import { CountryPicker } from '@src/presentation/forms/countryPicker';
import { Field } from '@src/presentation/forms/field';
import { FontPicker } from '@src/presentation/forms/fontPicker';
import {
  MultiSelectPicker,
  MultiSelectPickerContent,
  MultiSelectPickerItem,
  MultiSelectPickerTrigger,
} from '@src/presentation/forms/multiSelectPicker';
import { PillSelect } from '@src/presentation/forms/pillSelect';
import { TimezonePicker } from '@src/presentation/forms/timezonePicker';
import { TransferPicker } from '@src/presentation/forms/transferPicker';
import { settle } from '../../../support/Async';

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

const show = (render: () => VNodeChild): VueWrapper => mount({ render }, { attachTo: document.body });

const press = (target: Element, key: string): boolean =>
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

const rows = (): Array<string> =>
  [...document.querySelectorAll('[role=option]')].map((row) => row.textContent?.trim() ?? '');

async function search(text: string): Promise<void> {
  const input = document.querySelector<HTMLInputElement>('[role=dialog] input')!;
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await settle();
}

const letters = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
];

/** The pickers that let a locked field's reader change them. */
const lockCases: ReadonlyArray<readonly [string, Component, Record<string, unknown>]> = [
  ['CountryPicker', CountryPicker as Component, { countries: ['UZ', 'KZ'], defaultValue: 'UZ' }],
  ['TimezonePicker', TimezonePicker as Component, { timeZones: ['UTC', 'Asia/Tashkent'], defaultValue: 'UTC' }],
  ['PillSelect', PillSelect as Component, { label: 'Letter', options: letters, defaultValue: 'a' }],
];

describe.each(lockCases)('%s in a locked field', (_name, component, props) => {
  it.each(['isDisabled', 'isReadOnly'])('neither opens nor changes under %s', async (lock) => {
    const onUpdate = vi.fn();
    const wrapper = show(() =>
      h(Field, { label: 'Locked', [lock]: true }, () => h(component, { ...props, 'onUpdate:modelValue': onUpdate })),
    );
    await settle();
    const trigger = wrapper.get<HTMLButtonElement>('button[role=combobox]').element;
    expect(trigger.disabled).toBe(lock === 'isDisabled');
    trigger.click();
    press(trigger, 'ArrowDown');
    press(trigger, 'k');
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(onUpdate).not.toHaveBeenCalled();
  });
});

describe('PillSelect in a field', () => {
  it('names its panel and its list after the field', async () => {
    const wrapper = show(() => h(Field, { label: 'Letter' }, () => h(PillSelect, { options: letters })));
    wrapper.get<HTMLElement>('button[role=combobox]').element.click();
    await settle();
    const label = wrapper.get('label').attributes('id');
    for (const part of ['[role=dialog]', '[role=listbox]'])
      expect(document.querySelector(part)!.getAttribute('aria-labelledby')).toBe(label);
  });
});

describe('PillSelect in a form', () => {
  it('submits its value and returns to the default on a reset', async () => {
    const wrapper = show(() =>
      h('form', [h(PillSelect, { label: 'Letter', options: letters, defaultValue: 'a', name: 'letter' })]),
    );
    const form = wrapper.get('form').element as HTMLFormElement;
    expect(new FormData(form).get('letter')).toBe('a');
    wrapper.get<HTMLElement>('button[role=combobox]').element.click();
    await settle();
    [...document.querySelectorAll<HTMLElement>('[role=option]')].at(-1)!.click();
    await settle();
    expect(new FormData(form).get('letter')).toBe('b');
    form.reset();
    await settle();
    expect(new FormData(form).get('letter')).toBe('a');
  });
});

describe('FontPicker texts and search', () => {
  it('shows its localized placeholder for a value no font has, and the preview text of a row', async () => {
    const wrapper = show(() =>
      h(
        LocaleProvider,
        { messages: { 'FontPicker.placeholder': 'Schrift', 'FontPicker.previewText': 'Franz jagt' } },
        () => h(FontPicker, { modelValue: 'Missing' }),
      ),
    );
    expect(wrapper.get('button').text()).toBe('Schrift');
    wrapper.get<HTMLElement>('button').element.click();
    await settle();
    expect(rows()[0]).toContain('Franz jagt');
  });

  it('opens unfiltered after a search it was closed with', async () => {
    const trigger = show(() => h(FontPicker)).get<HTMLElement>('button').element;
    trigger.click();
    await settle();
    await search('Georgia');
    expect(rows()).toHaveLength(1);
    trigger.click();
    await settle();
    trigger.click();
    await settle();
    expect(document.querySelector<HTMLInputElement>('[role=dialog] input')!.value).toBe('');
    expect(rows().length).toBeGreaterThan(5);
  });
});

describe('TransferPicker in a form', () => {
  const members = ['a', 'b'].map((value) => ({ value, label: value.toUpperCase() }));
  const moveAll = (wrapper: VueWrapper): Promise<void> => wrapper.get('button[aria-label="Add all"]').trigger('click');

  it('returns to the default on a reset, and submits to the form named by `form`', async () => {
    const wrapper = show(() =>
      h('div', [
        h('form', { id: 'team' }),
        h(TransferPicker as Component, { options: members, name: 'm', form: 'team' }),
      ]),
    );
    const form = wrapper.get('form').element as HTMLFormElement;
    await moveAll(wrapper);
    expect(new FormData(form).getAll('m')).toEqual(['a', 'b']);
    form.reset();
    await settle();
    expect(new FormData(form).getAll('m')).toEqual([]);
  });

  it('moves nothing in a read-only field, and keeps both lists in reach', async () => {
    const onUpdate = vi.fn();
    const wrapper = show(() =>
      h(Field, { label: 'Team', isReadOnly: true }, () =>
        h(TransferPicker as Component, { options: members, 'onUpdate:modelValue': onUpdate }),
      ),
    );
    await moveAll(wrapper);
    await wrapper.get('[role=option]').trigger('dblclick');
    expect(onUpdate).not.toHaveBeenCalled();
    expect(wrapper.findAll('[role=listbox]').map((list) => list.attributes('tabindex'))).toEqual(['0', '0']);
  });
});

describe('MultiSelectPicker panel', () => {
  const mountPicker = (messages: Record<string, string> = {}): VueWrapper =>
    show(() =>
      h(LocaleProvider, { messages }, () =>
        h(MultiSelectPicker as Component, { defaultValue: ['a'] }, () => [
          h(MultiSelectPickerTrigger, { 'aria-label': 'Letters' }),
          h(MultiSelectPickerContent, { isSearchable: true }, () =>
            letters.map((letter) => h(MultiSelectPickerItem, { key: letter.value, ...letter })),
          ),
        ]),
      ),
    );

  it('shows the label of a row with no content of its own', async () => {
    mountPicker().get<HTMLElement>('button[role=combobox]').element.click();
    await settle();
    expect(rows()).toEqual(['Alpha', 'Beta']);
  });

  it('says when a search matches nothing', async () => {
    mountPicker().get<HTMLElement>('button[role=combobox]').element.click();
    await settle();
    await search('zzz');
    expect(rows()).toEqual(['No results']);
  });

  it('names its search and its remove buttons in the reader language', async () => {
    const wrapper = mountPicker({
      'SelectPickerContent.searchPlaceholder': 'Suchen…',
      'MultiSelectPicker.removeTag': '{label} entfernen',
    });
    await settle();
    expect(wrapper.find('[aria-label="Alpha entfernen"]').exists()).toBe(true);
    wrapper.get<HTMLElement>('button[role=combobox]').element.click();
    await settle();
    expect(document.querySelector('[role=dialog] input')!.getAttribute('aria-label')).toBe('Suchen…');
  });
});

describe('ComboboxPicker rows', () => {
  it('shows the label of a row with no content of its own', async () => {
    show(() =>
      h(ComboboxPicker as Component, { defaultOpen: true }, () => [
        h(ComboboxPickerInput, { 'aria-label': 'Letter' }),
        h(ComboboxPickerContent, null, () => letters.map((letter) => h(ComboboxPickerItem, { ...letter }))),
      ]),
    );
    await settle();
    expect(rows()).toEqual(['Alpha', 'Beta']);
  });
});

describe('TimezonePicker while closed', () => {
  it('formats the picked zone only, and every zone on the first open', async () => {
    const Formatter = Intl.DateTimeFormat;
    const formatter = vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(function (...options) {
      return new Formatter(...options);
    });
    const wrapper = show(() =>
      h(TimezonePicker, { timeZones: ['UTC', 'Asia/Baku', 'Asia/Dhaka', 'Asia/Dubai'], defaultValue: 'Asia/Baku' }),
    );
    expect(wrapper.get('button[role=combobox]').text()).toContain('Asia/Baku (GMT+04:00)');
    expect(formatter.mock.calls.length).toBeLessThanOrEqual(1);
    wrapper.get<HTMLElement>('button[role=combobox]').element.click();
    await settle();
    expect(rows()).toHaveLength(4);
  });
});
