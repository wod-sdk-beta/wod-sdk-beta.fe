import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { LocaleProvider } from '@src/foundation/i18n';
import { RussianSdkMessages } from '@src/foundation/i18n/messages/RussianSdkMessages';
import { AddressEditor, Field, type Address } from '@src/presentation/forms';
import { settle } from '../../../support/Async';

const austin: Address = { country: 'US', line1: '1 Main St', city: 'Austin', region: 'TX', postalCode: '73301' };

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

const render = (props: Record<string, unknown> = {}): VueWrapper =>
  mount(AddressEditor, { props, attachTo: document.body });

/** Returns the control a label of the address points at. */
function part(wrapper: VueWrapper, label: string) {
  const id = wrapper
    .findAll('label')
    .find((node) => node.text().startsWith(label))
    ?.attributes('for');
  return wrapper.get(`[id="${id}"]`);
}

/** Picks a row of the picker a label points at. */
async function pick(wrapper: VueWrapper, label: string, option: string): Promise<void> {
  await part(wrapper, label).trigger('click');
  await settle();
  const row = [...document.querySelectorAll<HTMLElement>('[role=option]')].find((node) =>
    node.textContent?.includes(option),
  );
  row!.click();
  await settle();
}

const last = (wrapper: VueWrapper): unknown => wrapper.emitted('update:modelValue')?.at(-1)?.[0];

describe('AddressEditor', () => {
  it('relabels the region and the postal code for the picked country, and clears the region', async () => {
    const wrapper = render({ defaultValue: austin });
    expect(part(wrapper, 'State').text()).toContain('TX');
    expect(part(wrapper, 'ZIP code').attributes('autocomplete')).toBe('postal-code');
    await pick(wrapper, 'Country', 'France');
    expect(last(wrapper)).toEqual({ ...austin, country: 'FR', region: '' });
    expect(part(wrapper, 'Région').attributes('autocomplete')).toBe('address-level1');
    expect(part(wrapper, 'Code postal').attributes('autocomplete')).toBe('postal-code');
  });

  it('takes every country, one with no format of its own too', async () => {
    const wrapper = render({ defaultValue: { ...austin, country: 'UZ', region: 'Tashkent' } });
    expect(part(wrapper, 'Country').text()).toContain('Uzbekistan');
    expect((part(wrapper, 'Region').element as HTMLInputElement).value).toBe('Tashkent');
    expect(part(wrapper, 'Postal code').attributes('autocomplete')).toBe('postal-code');
  });

  it('offers a country outside the list', async () => {
    const wrapper = render({ defaultValue: austin });
    await pick(wrapper, 'Country', 'Other');
    expect(last(wrapper)).toEqual({ ...austin, country: 'XX', region: '' });
    expect(part(wrapper, 'Country').text()).toContain('Other');
    expect(part(wrapper, 'Region').attributes('autocomplete')).toBe('address-level1');
  });

  const shared = { 'AddressEditor.region': 'Gebiet', 'AddressEditor.postalCode': 'Leitzahl' };

  it.each([
    ['a country with no words of its own', 'KZ', { ...RussianSdkMessages }, ['Регион', 'Почтовый индекс']],
    ['a country the provider has no words for', 'US', shared, ['Gebiet', 'Leitzahl']],
    ['a country with words of its own', 'US', { ...shared, 'AddressRegion.US': 'Staat' }, ['Staat', 'Leitzahl']],
    ['a country in English', 'US', {}, ['State', 'ZIP code']],
    ['a country with no format in English', 'KZ', {}, ['Region', 'Postal code']],
  ])('names the region and the postal code of %s', (_name, country, messages, labels) => {
    const host = mount(
      {
        render: () =>
          h(LocaleProvider, { messages }, () => h(AddressEditor, { defaultValue: { ...austin, country, region: '' } })),
      },
      { attachTo: document.body },
    );
    const texts = host.findAll('label').map((node) => node.text());
    expect(texts).toEqual(expect.arrayContaining(labels));
    host.unmount();
  });

  it.each([
    ['a code', 'FR', 'FR'],
    ['a code in lower case', 'uz', 'UZ'],
    ['an English name', 'United Kingdom', 'GB'],
    ['a name in the language of the page', 'Германия', 'DE'],
    ['a name without its accents', 'cote d’ivoire', 'CI'],
    ['a text that is no country', 'Atlantis', undefined],
    ['the current country', 'United States', undefined],
  ])('takes %s from the browser’s autofill', async (_name, text, country) => {
    const host = mount(
      { render: () => h(LocaleProvider, { locale: 'ru' }, () => h(AddressEditor, { defaultValue: austin })) },
      { attachTo: document.body },
    );
    const wrapper = host.getComponent(AddressEditor) as unknown as VueWrapper;
    const input = wrapper.get<HTMLInputElement>('input[autocomplete=country]');
    await input.setValue(text);
    await input.trigger('change');
    expect(last(wrapper)).toEqual(country && { ...austin, country, region: '' });
    // Emptied, since a browser skips a field that holds a value.
    expect(input.element.value).toBe('');
    expect(input.attributes('tabindex')).toBe('-1');
  });

  it('takes a listed region from the browser’s autofill', async () => {
    const wrapper = render({ defaultValue: austin });
    const input = wrapper.get<HTMLInputElement>('input[autocomplete=address-level1]');
    for (const text of ['ca', 'zz']) {
      await input.setValue(text);
      await input.trigger('change');
    }
    expect(wrapper.emitted('update:modelValue')).toEqual([[{ ...austin, region: 'CA' }]]);
  });

  it('reports each edit with the rest of the address', async () => {
    const wrapper = render({ defaultValue: austin });
    await part(wrapper, 'City').setValue('Dallas');
    expect(last(wrapper)).toEqual({ ...austin, city: 'Dallas' });
    await part(wrapper, 'Address line 2').setValue('Floor 2');
    await pick(wrapper, 'State', 'CA');
    expect(last(wrapper)).toEqual({ ...austin, city: 'Dallas', line2: 'Floor 2', region: 'CA' });
  });

  it('submits every part under its name, and returns to its first address on a reset', async () => {
    const host = mount(
      { render: () => h('form', h(AddressEditor, { name: 'home', defaultValue: austin })) },
      { attachTo: document.body },
    );
    const form = host.element as HTMLFormElement;
    const wrapper = host.getComponent(AddressEditor) as unknown as VueWrapper;
    await part(wrapper, 'City').setValue('Dallas');
    expect([...new FormData(form)]).toEqual([
      ['home.country', 'US'],
      ['home.line1', '1 Main St'],
      ['home.line2', ''],
      ['home.city', 'Dallas'],
      ['home.region', 'TX'],
      ['home.postalCode', '73301'],
    ]);
    form.reset();
    await settle();
    expect((part(wrapper, 'City').element as HTMLInputElement).value).toBe('Austin');
    expect(last(wrapper)).toEqual(austin);
  });

  it.each([
    ['disabled', { isDisabled: true }],
    ['read-only', { isReadOnly: true }],
  ])('keeps the address in a %s Field', async (_name, lock) => {
    const host = mount(
      { render: () => h(Field, { label: 'Address', ...lock }, () => h(AddressEditor, { defaultValue: austin })) },
      { attachTo: document.body },
    );
    const wrapper = host.getComponent(AddressEditor) as unknown as VueWrapper;
    await settle();
    for (const input of wrapper.findAll<HTMLInputElement>('input:not([type=hidden])')) {
      expect(input.element.disabled || input.element.readOnly).toBe(true);
      input.element.value = 'other';
      input.element.dispatchEvent(new Event('input', { bubbles: true }));
    }
    (part(wrapper, 'Country').element as HTMLElement).click();
    await settle();
    expect(document.querySelector('[role=option]')).toBeNull();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('is the group its Field names, and speaks the language of the page', async () => {
    const messages = { 'AddressEditor.city': 'Stadt', 'AddressRegion.US': 'Bundesstaat' };
    const host = mount(
      {
        render: () =>
          h(LocaleProvider, { messages }, () =>
            h(Field, { label: 'Address', helper: 'Where to send it' }, () => h(AddressEditor)),
          ),
      },
      { attachTo: document.body },
    );
    await settle();
    const wrapper = host.getComponent(AddressEditor) as unknown as VueWrapper;
    expect(wrapper.attributes('role')).toBe('group');
    expect(document.getElementById(wrapper.attributes('aria-labelledby')!)?.textContent).toContain('Address');
    expect(part(wrapper, 'Stadt').attributes('autocomplete')).toBe('address-level2');
    expect(part(wrapper, 'Bundesstaat').attributes('role')).toBe('combobox');
    const ids = wrapper.findAll('[id]').map((node) => node.attributes('id'));
    expect(new Set(ids).size).toBe(ids.length);
  });
});
