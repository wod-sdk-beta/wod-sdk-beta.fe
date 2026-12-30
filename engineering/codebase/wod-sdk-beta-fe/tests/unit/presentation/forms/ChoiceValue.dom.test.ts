import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, nextTick, type Component } from 'vue';
import {
  ComboboxPicker,
  ComboboxPickerInput,
  ListboxPicker,
  ListboxPickerItem,
  PillSelect,
  SliderInput,
  ToggleGroup,
  type ToggleGroupOption,
} from '@src/presentation/forms';

const wrappers: Array<VueWrapper> = [];
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

async function settle(): Promise<void> {
  for (let tick = 0; tick < 4; tick += 1) await nextTick();
  const at = Date.now();
  while (Date.now() === at) await Promise.resolve();
}

function render(component: unknown, props: Record<string, unknown>): VueWrapper {
  const wrapper = mount(component as Component, { props, attachTo: document.body });
  wrappers.push(wrapper);
  return wrapper;
}

const choices: Array<ToggleGroupOption> = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Bravo' },
];

/** The payload of the last `update:modelValue` emit, or `undefined` when none fired. */
function lastEmit(wrapper: VueWrapper): unknown {
  return wrapper.emitted('update:modelValue')?.at(-1)?.[0];
}

describe('ToggleGroup payload', () => {
  it('ToggleGroup is-multiple emits the pressed values as an array', async () => {
    const wrapper = render(ToggleGroup, { options: choices, isMultiple: true });
    const [alpha, bravo] = wrapper.findAll('button');
    await alpha!.trigger('click');
    await bravo!.trigger('click');
    expect(lastEmit(wrapper)).toEqual(['a', 'b']);
  });

  it('ToggleGroup single emits the pressed value', async () => {
    const wrapper = render(ToggleGroup, { options: choices });
    await wrapper.findAll('button')[1]!.trigger('click');
    expect(lastEmit(wrapper)).toBe('b');
  });
});

describe('ListboxPicker payload', () => {
  const Single = defineComponent({
    components: { ListboxPicker: ListboxPicker as Component, ListboxPickerItem },
    template: `<ListboxPicker><ListboxPickerItem value="a">Alpha</ListboxPickerItem><ListboxPickerItem value="b">Bravo</ListboxPickerItem></ListboxPicker>`,
  });

  it('ListboxPicker single starts with nothing chosen', async () => {
    const wrapper = render(Single, {});
    const options = wrapper.findAll('[role=option]');
    expect(options).toHaveLength(2);
    expect(options.some((option) => option.attributes('aria-selected') === 'true')).toBe(false);
    await options[1]!.trigger('click');
    const picker = wrapper.findComponent(ListboxPicker as Component);
    expect(picker.emitted('update:modelValue')?.at(-1)).toEqual(['b']);
  });
});

describe('a bare is-multiple attribute', () => {
  const MultipleList = defineComponent({
    components: { ListboxPicker: ListboxPicker as Component, ListboxPickerItem },
    template: `<ListboxPicker is-multiple><ListboxPickerItem value="a">Alpha</ListboxPickerItem><ListboxPickerItem value="b">Bravo</ListboxPickerItem></ListboxPicker>`,
  });
  const MultiplePills = defineComponent({
    components: { PillSelect: PillSelect as Component },
    setup: () => ({
      options: [
        { value: 'a', label: 'Alpha' },
        { value: 'b', label: 'Bravo' },
      ],
    }),
    template: `<PillSelect is-multiple label="Letters" :options="options" />`,
  });

  const MultipleToggle = defineComponent({
    components: { ToggleGroup: ToggleGroup as Component },
    setup: () => ({ options: choices }),
    template: `<ToggleGroup is-multiple :options="options" />`,
  });

  it('a bare is-multiple attribute turns the multiple mode on for ToggleGroup', async () => {
    const wrapper = render(MultipleToggle, {});
    const [alpha, bravo] = wrapper.findAll('button');
    const group = wrapper.findComponent(ToggleGroup as Component);
    await alpha!.trigger('click');
    expect(group.emitted('update:modelValue')?.at(-1)).toEqual([['a']]);
    await bravo!.trigger('click');
    expect(group.emitted('update:modelValue')?.at(-1)).toEqual([['a', 'b']]);
  });

  it('a bare is-multiple attribute turns the multiple mode on for ListboxPicker', async () => {
    const wrapper = render(MultipleList, {});
    expect(wrapper.get('[role=listbox]').attributes('aria-multiselectable')).toBe('true');
    await wrapper.findAll('[role=option]')[0]!.trigger('click');
    const picker = wrapper.findComponent(ListboxPicker as Component);
    expect(picker.emitted('update:modelValue')?.at(-1)).toEqual([['a']]);
  });

  it('a bare is-multiple attribute turns the multiple mode on for PillSelect', async () => {
    const wrapper = render(MultiplePills, {});
    const field = wrapper.get<HTMLElement>('[data-pill-select]').element;
    field.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
    await settle();
    const listbox = document.querySelector<HTMLElement>('[role=listbox]');
    expect(listbox?.getAttribute('aria-multiselectable')).toBe('true');
    document.querySelectorAll<HTMLElement>('[role=option]')[0]!.click();
    await settle();
    const select = wrapper.findComponent(PillSelect as Component);
    expect(select.emitted('update:modelValue')?.at(-1)).toEqual([['a']]);
  });
});

describe('single-shape picker payloads', () => {
  const Combobox = defineComponent({
    components: { ComboboxPicker, ComboboxPickerInput },
    template: `<ComboboxPicker default-value="x" default-input-value="Xray"><ComboboxPickerInput aria-label="Kind" /></ComboboxPicker>`,
  });

  it('ComboboxPicker clears to null', async () => {
    const wrapper = render(Combobox, {});
    const input = wrapper.get<HTMLInputElement>('input[role=combobox]');
    expect(input.attributes('aria-expanded')).toBe('false');
    await input.trigger('keydown', { key: 'Escape' });
    await settle();
    const picker = wrapper.findComponent(ComboboxPicker as Component);
    expect(picker.emitted('update:modelValue')?.at(-1)).toEqual([null]);
    expect(input.element.value).toBe('');
  });

  it('SliderInput emits a number', async () => {
    const wrapper = render(SliderInput, { defaultValue: 10 });
    const input = wrapper.get<HTMLInputElement>('input[type=range]');
    input.element.value = '42';
    await input.trigger('input');
    expect(lastEmit(wrapper)).toBe(42);
  });
});
