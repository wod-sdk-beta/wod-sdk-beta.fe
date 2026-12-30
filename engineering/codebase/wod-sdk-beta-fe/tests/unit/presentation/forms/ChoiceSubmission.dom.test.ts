import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { h, nextTick, type VNode } from 'vue';
import {
  CheckboxField,
  CheckboxGroup,
  ChoiceCard,
  RadioField,
  RadioGroup,
  ToggleGroup,
  ToggleGroupItem,
  ToggleInput,
} from '@src/presentation/forms';

function mountForm(render: () => VNode | Array<VNode>): HTMLFormElement {
  return mount({ render: () => h('form', render()) }, { attachTo: document.body }).element as HTMLFormElement;
}

const plans = () => [h(RadioField, { value: 'free', label: 'Free' }), h(RadioField, { value: 'pro', label: 'Pro' })];
const toppings = () => [
  h(CheckboxField, { value: 'ham', label: 'Ham' }),
  h(CheckboxField, { value: 'egg', label: 'Egg' }),
  h(CheckboxField, { value: 'oil', label: 'Oil' }),
];

describe('choice controls submit their values', () => {
  it('submits the picked radio under the group name, not `on`', () => {
    const form = mountForm(() => h(RadioGroup, { name: 'plan', defaultValue: 'pro' }, plans));
    expect(new FormData(form).getAll('plan')).toEqual(['pro']);
  });

  it('submits the picked choice card under the group name', () => {
    const form = mountForm(() =>
      h(RadioGroup, { name: 'plan', defaultValue: 'team' }, () => [h(ChoiceCard, { value: 'team', label: 'Team' })]),
    );
    expect(new FormData(form).getAll('plan')).toEqual(['team']);
  });

  it('submits every ticked box of a named group under its name', async () => {
    const form = mountForm(() => h(CheckboxGroup, { name: 'toppings', defaultValue: ['ham', 'oil'] }, toppings));
    expect(new FormData(form).getAll('toppings')).toEqual(['ham', 'oil']);

    form.querySelectorAll<HTMLInputElement>('input[type=checkbox]')[1]!.click();
    await nextTick();
    expect(new FormData(form).getAll('toppings')).toEqual(['ham', 'egg', 'oil']);
  });

  it('submits a lone field value under its own name', () => {
    const form = mountForm(() => [
      h(CheckboxField, { name: 'terms', value: 'accepted', label: 'Terms', defaultValue: true }),
      h(RadioField, { name: 'mail', value: 'weekly', label: 'Weekly', defaultValue: true }),
    ]);
    expect([...new FormData(form)]).toEqual([
      ['terms', 'accepted'],
      ['mail', 'weekly'],
    ]);
  });

  it('submits the pressed toggles of a group once, under the name of the group alone', async () => {
    const views = () => [
      h(ToggleGroupItem, { value: 'day', label: 'Day', name: 'item' }),
      h(ToggleGroupItem, { value: 'week', label: 'Week', name: 'item' }),
    ];
    const form = mountForm(() => [
      h(ToggleGroup, { name: 'view', defaultValue: 'day' }, { default: views }),
      h(ToggleGroup, { name: 'views', isMultiple: true, defaultValue: ['day', 'week'] }, { default: views }),
      h(ToggleGroup, { name: 'none' }, { default: views }),
    ]);
    expect([...new FormData(form)]).toEqual([
      ['view', 'day'],
      ['views', 'day'],
      ['views', 'week'],
      ['none', ''],
    ]);
  });

  it('submits a lone toggle as a checkbox does: its value while pressed, nothing while released', async () => {
    const form = mountForm(() => [
      h(ToggleInput, { name: 'bold', defaultValue: true }, () => 'Bold'),
      h(ToggleInput, { name: 'wide', value: 'full' }, () => 'Wide'),
    ]);
    expect([...new FormData(form)]).toEqual([['bold', 'on']]);
    for (const button of form.querySelectorAll('button')) button.click();
    await nextTick();
    expect([...new FormData(form)]).toEqual([['wide', 'full']]);
  });

  it('hands the `form` of a group outside its form to every item', () => {
    const host = mount(
      {
        render: () =>
          h('div', [
            h('form', { id: 'order' }),
            h(RadioGroup, { name: 'plan', form: 'order', defaultValue: 'pro' }, plans),
            h(CheckboxGroup, { name: 'toppings', form: 'order' }, toppings),
          ]),
      },
      { attachTo: document.body },
    ).element as HTMLElement;
    const inputs = [...host.querySelectorAll<HTMLInputElement>('input:not([type=hidden])')];
    expect(inputs.map((input) => input.getAttribute('form'))).toEqual(inputs.map(() => 'order'));
  });
});
