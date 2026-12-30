import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { h, nextTick } from 'vue';
import { Size } from '@src/foundation/styles';
import { ChoicePicker, Field, type ChoicePickerProps } from '@src/presentation/forms';

const choices = [
  { value: 'day', label: 'Every day' },
  { value: 'week', label: 'Every week', note: 'Mondays' },
];

function mountPicker(props: Partial<ChoicePickerProps>, attrs: Record<string, unknown> = {}) {
  return mount(ChoicePicker, {
    props: { choices, label: 'Repeat', modelValue: 'day', ...props },
    attrs,
    attachTo: document.body,
  });
}

const field = (wrapper: VueWrapper) => wrapper.get('[role="combobox"]');

async function optionsOf(wrapper: VueWrapper) {
  await field(wrapper).trigger('click');
  await flushPromises();
  return [...document.querySelectorAll<HTMLElement>('[role="option"]')];
}

describe('ChoicePicker', () => {
  it('names the control and its panel, and shows the chosen label without its note', async () => {
    const wrapper = mountPicker({ modelValue: 'week' });
    expect(field(wrapper).attributes('aria-label')).toBe('Repeat');
    expect(field(wrapper).text()).toBe('Every week');

    await optionsOf(wrapper);
    expect(document.querySelector('[role="dialog"]')?.getAttribute('aria-label')).toBe('Repeat');
  });

  it('lists the choices in order, each with its note', async () => {
    const options = await optionsOf(mountPicker({}));
    expect(options.map((option) => option.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      'Every day',
      'Every week · Mondays',
    ]);
  });

  it('emits a newly picked value, and nothing for the held one', async () => {
    const wrapper = mountPicker({ modelValue: 'week' });
    (await optionsOf(wrapper))[1]!.click();
    await flushPromises();
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();

    (await optionsOf(wrapper))[0]!.click();
    await flushPromises();
    expect(wrapper.emitted('update:modelValue')).toEqual([['day']]);
  });

  it('shows its placeholder while no choice holds the value, and the value itself without one', () => {
    expect(field(mountPicker({ modelValue: '', placeholder: 'Choose' })).text()).toBe('Choose');
    expect(field(mountPicker({ modelValue: 'year' })).text()).toBe('year');
  });

  it('opens nothing while disabled', async () => {
    expect(await optionsOf(mountPicker({ isDisabled: true }))).toEqual([]);
  });

  it('inherits the disabled state of a Field', async () => {
    const wrapper = mount(
      {
        render: () =>
          h(Field, { label: 'Repeat', isDisabled: true }, () =>
            h(ChoicePicker, { choices, label: 'Repeat', modelValue: 'day' }),
          ),
      },
      { attachTo: document.body },
    );
    await nextTick();
    expect(wrapper.get('[role="combobox"]').attributes('disabled')).toBeDefined();
  });

  it('submits its value under its name, in its own form or another', () => {
    const host = mount(
      {
        render: () =>
          h('div', [
            h('form', { id: 'own' }, [h(ChoicePicker, { choices, modelValue: 'week', name: 'repeat' })]),
            h('form', { id: 'other' }),
            h(ChoicePicker, { choices, modelValue: 'day', name: 'repeat', form: 'other' }),
          ]),
      },
      { attachTo: document.body },
    );
    expect(new FormData(host.get<HTMLFormElement>('#own').element).getAll('repeat')).toEqual(['week']);
    expect(host.get('input[name=repeat][form=other]').attributes('value')).toBe('day');
  });

  it('keeps its focus and opens nothing while read-only', async () => {
    const wrapper = mountPicker({ isReadOnly: true });
    expect(await optionsOf(wrapper)).toEqual([]);
    expect(field(wrapper).attributes('aria-readonly')).toBe('true');
    expect(field(wrapper).attributes('disabled')).toBeUndefined();
  });

  it('takes the name of its Field without a label of its own', async () => {
    const wrapper = mount(
      { render: () => h(Field, { label: 'Repeat' }, () => h(ChoicePicker, { choices, modelValue: 'day' })) },
      { attachTo: document.body },
    );
    await nextTick();
    const names = field(wrapper).attributes('aria-labelledby')!.split(' ');
    expect(names.map((id) => document.getElementById(id)?.textContent?.trim())).toEqual(['Repeat']);
  });

  it('gives the control its size and its caller attributes', () => {
    const small = mountPicker({ size: Size.Sm }, { class: 'max-w-40', 'data-cadence': '' });
    const medium = mountPicker({});
    expect(field(small).classes()).toEqual(expect.arrayContaining(['max-w-40', 'min-w-0']));
    expect(field(small).attributes('data-cadence')).toBe('');
    expect(field(small).classes().join(' ')).not.toBe(field(medium).classes().join(' '));
  });

  it('puts a search box over the list when asked, and filters by label', async () => {
    await optionsOf(mountPicker({ isSearchable: true }));
    const search = document.querySelector<HTMLInputElement>('[role="dialog"] input')!;
    search.value = 'week';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    await flushPromises();
    const shown = [...document.querySelectorAll('[role="option"]')].map((option) => option.textContent);
    expect(shown).toHaveLength(1);
    expect(shown[0]).toContain('Every week');
  });

  it('finds a choice by its search text', async () => {
    const wrapper = mountPicker({
      isSearchable: true,
      choices: [
        { value: 'day', label: 'Every day' },
        { value: 'week', label: 'Every week', searchText: 'sabbath' },
      ],
    });
    await optionsOf(wrapper);
    const search = document.querySelector<HTMLInputElement>('[role="dialog"] input')!;
    search.value = 'sabbath';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    await flushPromises();
    const shown = [...document.querySelectorAll('[role="option"]')].map((option) => option.textContent?.trim());
    expect(shown).toEqual(['Every week']);
  });
});
