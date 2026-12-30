import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { h, nextTick, type Component } from 'vue';
import CheckboxInput from '@src/presentation/forms/checkboxInput/CheckboxInput.vue';
import RadioInput from '@src/presentation/forms/radioInput/RadioInput.vue';
import SwitchInput from '@src/presentation/forms/switchInput/SwitchInput.vue';

it.each([
  ['CheckboxInput', CheckboxInput],
  ['SwitchInput', SwitchInput],
  ['RadioInput', RadioInput],
] as const)('%s reverts the native box when its controlled owner declines the change', async (_name, control) => {
  const wrapper = mount(control as Component, { props: { modelValue: false }, attachTo: document.body });
  const input = wrapper.get('input').element as HTMLInputElement;
  input.checked = true;
  input.dispatchEvent(new Event('change', { bubbles: true }));
  expect(wrapper.emitted('update:modelValue')).toEqual([[true]]);
  await nextTick();
  expect(input.checked).toBe(false);
  await wrapper.setProps({ modelValue: true });
  expect(input.checked).toBe(true);
});

it('CheckboxInput stays mixed when its owner declines the change', async () => {
  const wrapper = mount(CheckboxInput, {
    props: { modelValue: false, isIndeterminate: true },
    attachTo: document.body,
  });
  await nextTick();
  const input = wrapper.get('input').element as HTMLInputElement;
  /* What a browser does to a pressed box before it reports the change. */
  input.indeterminate = false;
  input.checked = true;
  input.dispatchEvent(new Event('change', { bubbles: true }));
  await nextTick();
  expect(input.indeterminate).toBe(true);
  expect(input.checked).toBe(false);
});

describe('RadioInput siblings sharing a name', () => {
  function mountPair(props: [Record<string, unknown>, Record<string, unknown>]): Array<HTMLInputElement> {
    const host = mount(
      {
        render: () =>
          h(
            'form',
            props.map((own) => h(RadioInput, { name: 'plan', ...own })),
          ),
      },
      { attachTo: document.body },
    );
    return host.findAll('input').map((input) => input.element as HTMLInputElement);
  }

  it('report every pick while uncontrolled, a second one of the same radio included', async () => {
    const picks: Array<string> = [];
    const radios = mountPair([
      { 'onUpdate:modelValue': (isPicked: boolean) => picks.push(`free ${isPicked}`) },
      { 'onUpdate:modelValue': (isPicked: boolean) => picks.push(`pro ${isPicked}`) },
    ]);
    for (const index of [0, 1, 0, 1]) {
      radios[index]!.click();
      await nextTick();
    }
    expect(picks).toEqual(['free true', 'pro true', 'free true', 'pro true']);
  });

  it('go back to the picked one when the owner declines another', async () => {
    const radios = mountPair([{ modelValue: true }, { modelValue: false }]);
    radios[1]!.click();
    await nextTick();
    expect(radios.map((radio) => radio.checked)).toEqual([true, false]);
  });
});
