import { mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref, type Component } from 'vue';
import {
  ChoicePicker,
  MultiSelectPicker,
  MultiSelectPickerContent,
  MultiSelectPickerItem,
  MultiSelectPickerTrigger,
} from '@src/presentation/forms';
import { pickOption } from '@src/testing';

const wrappers: Array<VueWrapper> = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  vi.useRealTimers();
  document.body.innerHTML = '';
});

const choices = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week', note: 'Mondays' },
];

function picker(extra: Record<string, unknown> = {}) {
  const chosen = ref('day');
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(ChoicePicker, {
          label: 'Repeat',
          choices,
          modelValue: chosen.value,
          'onUpdate:modelValue': (value: string) => (chosen.value = value),
          ...extra,
        }),
    }),
    { attachTo: document.body },
  );
  wrappers.push(wrapper);
  return { chosen, trigger: wrapper.get('button').element };
}

describe('pickOption', () => {
  it('opens the picker, picks by spoken text and waits for the list to leave', async () => {
    const { chosen, trigger } = picker();

    await pickOption(trigger, 'Week · Mondays');

    expect(chosen.value).toBe('week');
    expect(document.querySelector('[role="listbox"]')).toBeNull();
  });

  it('picks in a picker that is already open', async () => {
    const { chosen, trigger } = picker({ isSearchable: true });
    (trigger as HTMLElement).click();

    await pickOption(trigger, 'Week · Mondays');

    expect(chosen.value).toBe('week');
  });

  it('leaves a multiple-choice list open', async () => {
    const picked = ref<Array<string>>([]);
    const wrapper = mount(
      defineComponent({
        setup: () => () =>
          h(
            MultiSelectPicker as Component,
            {
              modelValue: picked.value,
              'onUpdate:modelValue': (value: ReadonlyArray<string>) => (picked.value = [...value]),
            },
            () => [
              h(MultiSelectPickerTrigger),
              h(MultiSelectPickerContent, null, () =>
                ['One', 'Two'].map((label) => h(MultiSelectPickerItem, { value: label, label }, () => label)),
              ),
            ],
          ),
      }),
      { attachTo: document.body },
    );
    wrappers.push(wrapper);
    const trigger = wrapper.get('button').element;

    await pickOption(trigger, 'One');
    await pickOption(trigger, 'Two');

    expect(picked.value).toEqual(['One', 'Two']);
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();
  });

  it('refuses a disabled option, and gives up on a single-choice list that stays open', async () => {
    document.body.innerHTML = `
      <button aria-expanded="true" aria-controls="list"></button>
      <div id="list"><div role="option" aria-disabled="true">Off</div><div role="option">Stuck</div></div>`;
    const trigger = document.querySelector('button')!;

    await expect(pickOption(trigger, 'Off')).rejects.toThrow('The option "Off" is disabled');

    vi.useFakeTimers();
    const stuck = expect(pickOption(trigger, 'Stuck')).rejects.toThrow('The picker stayed open after "Stuck"');
    await vi.runAllTimersAsync();
    await stuck;
  });

  it('finds the list of a trigger that names it only while it is open', async () => {
    document.body.innerHTML = `
      <button aria-expanded="false"></button>
      <div id="list" aria-multiselectable="true"><div role="option">One</div></div>`;
    const trigger = document.querySelector('button')!;
    trigger.addEventListener('click', () => {
      // A component renders the attribute on its next update, not in the click itself.
      queueMicrotask(() => trigger.setAttribute('aria-controls', 'list'));
    });
    const picked = vi.fn();
    document.querySelector('[role="option"]')!.addEventListener('click', picked);

    await pickOption(trigger, 'One');

    expect(picked).toHaveBeenCalledOnce();
  });

  it('says what it saw when there is no such option', async () => {
    const { trigger } = picker();

    vi.useFakeTimers();
    const missing = expect(pickOption(trigger, 'Month')).rejects.toThrow(
      'No option "Month" in the picker: [Day, Week · Mondays]',
    );
    await vi.runAllTimersAsync();
    await missing;
  });
});
