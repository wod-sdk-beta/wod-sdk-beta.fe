import { afterEach, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type Component } from 'vue';
import { ComboboxPicker } from '@src/presentation/forms/comboboxPicker';
import { MultiSelectPicker } from '@src/presentation/forms/multiSelectPicker';
import { SelectPicker } from '@src/presentation/forms/selectPicker';
import '@src/index.css';

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

const options = Array.from({ length: 300 }, (_, index) => ({ value: `v${index}`, label: `Option ${index}` }));

function show(picker: Component, props: Record<string, unknown>): void {
  wrapper = mount(
    { render: () => h('div', { style: 'height: 3000px' }, [h(picker, { options, 'aria-label': 'Option', ...props })]) },
    { attachTo: document.body },
  );
}

const control = (): HTMLElement => document.querySelector<HTMLElement>('[role=combobox]')!;
const list = (): HTMLElement | null => document.querySelector<HTMLElement>('[role=listbox]');
const rowNamed = (label: string): HTMLElement =>
  [...document.querySelectorAll<HTMLElement>('[role=option]')].find((row) => row.textContent?.trim() === label)!;

const pickers: ReadonlyArray<[string, Component, Record<string, unknown>]> = [
  ['SelectPicker', SelectPicker as Component, { modelValue: 'v250' }],
  ['a searchable SelectPicker', SelectPicker as Component, { modelValue: 'v250', isSearchable: true }],
  ['MultiSelectPicker', MultiSelectPicker as Component, { modelValue: ['v250'] }],
  ['ComboboxPicker', ComboboxPicker as Component, { modelValue: 'v250' }],
];

it.each(pickers)(
  '%s opens with its picked row in sight, and leaves the page where it is',
  async (_name, picker, props) => {
    show(picker, props);
    control().focus();
    if (!list()) control().click();
    await expect.poll(() => list()?.getAnimations({ subtree: true }).length ?? 1).toBe(0);
    const frame = list()!.getBoundingClientRect();
    const row = rowNamed('Option 250').getBoundingClientRect();
    expect(row.top).toBeGreaterThanOrEqual(frame.top - 1);
    expect(row.bottom).toBeLessThanOrEqual(frame.bottom + 1);
    expect(window.scrollY).toBe(0);
  },
);

it('ComboboxPicker keeps the focus in its box while the mouse picks a row', async () => {
  show(ComboboxPicker as Component, {});
  await userEvent.click(control());
  await expect.poll(list).not.toBeNull();
  await userEvent.click(rowNamed('Option 2'));
  await expect.poll(list).toBeNull();
  expect((control() as HTMLInputElement).value).toBe('Option 2');
  expect(document.activeElement).toBe(control());
});

it('MultiSelectPicker keeps the focus on its control after the mouse removes a tag', async () => {
  show(MultiSelectPicker as Component, { defaultValue: ['v1', 'v2'] });
  await userEvent.click(document.querySelector('[aria-label="Remove Option 1"]')!);
  expect(document.querySelector('[aria-label="Remove Option 1"]')).toBeNull();
  expect(document.activeElement).toBe(control());
});
