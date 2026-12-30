import { flushPromises, mount, type VueWrapper } from '@vue/test-utils';
import { Star } from 'lucide-vue-next';
import { describe, expect, it } from 'vitest';
import { h, nextTick, type Component } from 'vue';
import { Size } from '@src/foundation/styles';
import { CheckboxInput } from '@src/presentation/forms/checkboxInput';
import { ChoiceCard } from '@src/presentation/forms/choiceCard';
import { Field } from '@src/presentation/forms/field';
import { OptionTileGroupField } from '@src/presentation/forms/optionTileGroupField';
import { OptionTilePicker } from '@src/presentation/forms/optionTilePicker';
import { RatingPicker } from '@src/presentation/forms/ratingPicker';
import { ReactionPicker } from '@src/presentation/forms/reactionPicker';
import { SwitchInput } from '@src/presentation/forms/switchInput';
import { ToggleGroup } from '@src/presentation/forms/toggleGroup';
import { ToggleInput } from '@src/presentation/forms/toggleInput';

function mountIt(component: Component, props: Record<string, unknown> = {}, slot?: () => unknown): VueWrapper {
  return mount({ render: () => h(component, props, slot) }, { attachTo: document.body });
}

const buttons = (wrapper: VueWrapper): Array<HTMLButtonElement> => [
  ...(wrapper.element as HTMLElement).parentElement!.querySelectorAll<HTMLButtonElement>('button'),
];

function describedText(element: Element): string {
  const ids = element.getAttribute('aria-describedby')?.split(' ') ?? [];
  return ids.map((id) => document.getElementById(id)?.textContent?.trim()).join(' ');
}

/* The group is generic over its value, which `h` cannot type. */
const Group = ToggleGroup as Component;

const options = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' },
];

describe('ToggleGroup hands its size and locks to every item', () => {
  const slotItem = () => h(ToggleInput, { value: 'c' }, () => 'C');

  it('sizes option and slot items alike, and leaves an item its own size', () => {
    const plain = buttons(mountIt(Group, { options }, slotItem)).map((button) => button.className);
    const small = buttons(mountIt(Group, { options, size: Size.Sm }, slotItem)).map((button) => button.className);
    expect(small).toHaveLength(3);
    for (const [index, classes] of small.entries()) expect(classes).not.toBe(plain[index]);

    const own = () => h(ToggleInput, { value: 'c', size: Size.Md }, () => 'C');
    const mixed = buttons(mountIt(Group, { options, size: Size.Sm }, own)).map((button) => button.className);
    expect(mixed[2]).toBe(plain[2]);
  });

  it('disables every item', () => {
    const wrapper = mountIt(Group, { options, isDisabled: true }, slotItem);
    expect(buttons(wrapper).map((button) => button.disabled)).toEqual([true, true, true]);
  });

  it('keeps the selection while read-only, with every item focusable and saying so', async () => {
    const wrapper = mountIt(Group, { options, defaultValue: 'a', isReadOnly: true }, slotItem);
    const [first, second, third] = buttons(wrapper);
    second!.click();
    third!.click();
    await nextTick();

    expect(buttons(wrapper).map((button) => button.getAttribute('aria-pressed'))).toEqual(['true', 'false', 'false']);
    expect(first!.disabled).toBe(false);
    expect(first!.getAttribute('aria-disabled')).toBeNull();
    expect(second!.hasAttribute('data-readonly')).toBe(true);
    expect(describedText(second!)).toBe('Read only');
  });
});

describe('ReactionPicker holds its pressed emoji as a model', () => {
  const emojis = ['👍', '🎉'];

  it('toggles an uncontrolled selection and reports it', async () => {
    const emitted: Array<unknown> = [];
    const wrapper = mountIt(ReactionPicker, {
      emojis,
      defaultValue: ['👍'],
      'onUpdate:modelValue': (value: unknown) => emitted.push(value),
    });
    const [thumb, party] = buttons(wrapper);
    party!.click();
    await nextTick();
    thumb!.click();
    await nextTick();

    expect(emitted).toEqual([['👍', '🎉'], ['🎉']]);
    expect(buttons(wrapper).map((button) => button.getAttribute('aria-pressed'))).toEqual(['false', 'true']);
  });

  it.each([{ isDisabled: true }, { isReadOnly: true }])('refuses presses and the full picker with %o', async (lock) => {
    let opened = 0;
    const emitted: Array<unknown> = [];
    const wrapper = mountIt(ReactionPicker, {
      emojis,
      onMore: () => (opened += 1),
      'onUpdate:modelValue': (value: unknown) => emitted.push(value),
      ...lock,
    });
    for (const button of buttons(wrapper)) button.click();
    await nextTick();

    expect(emitted).toEqual([]);
    expect(opened).toBe(0);
  });

  it('goes back to its first emoji when the form is reset', async () => {
    const wrapper = mountIt({ render: () => h('form', [h(ReactionPicker, { emojis, defaultValue: ['👍'] })]) });
    const form = wrapper.get('form').element as HTMLFormElement;
    form.querySelectorAll('button')[1]!.click();
    await nextTick();
    form.reset();
    await flushPromises();
    expect([...form.querySelectorAll('button')].map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'true',
      'false',
    ]);
  });

  it('stays reachable while read-only and says so', () => {
    const wrapper = mountIt(ReactionPicker, { emojis, isReadOnly: true });
    const toolbar = wrapper.element as HTMLElement;
    expect(buttons(wrapper)[0]!.disabled).toBe(false);
    expect(buttons(wrapper)[0]!.tabIndex).toBe(0);
    expect(describedText(toolbar)).toBe('Read only');
  });
});

describe('option tiles', () => {
  it('chooses nothing while read-only', async () => {
    let picks = 0;
    const wrapper = mountIt(OptionTilePicker, {
      label: 'Wide',
      isSelected: false,
      isReadOnly: true,
      onSelect: () => (picks += 1),
    });
    const tile = buttons(wrapper)[0]!;
    tile.click();
    await nextTick();

    expect(picks).toBe(0);
    expect(tile.disabled).toBe(false);
    expect(describedText(tile)).toBe('Read only');
  });

  it('disables the whole fieldset under a disabled Field', () => {
    const wrapper = mountIt(Field, { label: 'Tiles', isDisabled: true }, () =>
      h(OptionTileGroupField, { label: 'Tiles' }, () => h(OptionTilePicker, { label: 'Wide', isSelected: false })),
    );
    expect((wrapper.element as HTMLElement).querySelector('fieldset')!.disabled).toBe(true);
  });
});

describe('ChoiceCard', () => {
  it('draws the icon component it is given', () => {
    const wrapper = mountIt(ChoiceCard, { label: 'Pro', icon: Star });
    expect((wrapper.element as HTMLElement).querySelector('svg')).not.toBeNull();
  });
});

describe.each([
  ['CheckboxInput', CheckboxInput],
  ['SwitchInput', SwitchInput],
])('%s read-only', (_name, component) => {
  it('keeps its value, stays focusable and announces it', async () => {
    const emitted: Array<unknown> = [];
    const wrapper = mountIt(component, {
      defaultValue: true,
      isReadOnly: true,
      'onUpdate:modelValue': (value: unknown) => emitted.push(value),
    });
    const input = (wrapper.element as HTMLElement).querySelector('input')!;
    input.click();
    input.checked = false;
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await nextTick();

    expect(emitted).toEqual([]);
    expect(input.checked).toBe(true);
    expect(input.disabled).toBe(false);
    expect(input.getAttribute('aria-readonly')).toBe('true');
  });
});

describe('RatingPicker in a form', () => {
  function values(isReadOnly: boolean): Array<FormDataEntryValue> {
    const wrapper = mountIt({
      render: () => h('form', [h(RatingPicker, { name: 'stars', defaultValue: 4, isReadOnly })]),
    });
    return new FormData(wrapper.element as HTMLFormElement).getAll('stars');
  }

  it.each([false, true])('submits its rating once, read-only %s', (isReadOnly) => {
    expect(values(isReadOnly)).toEqual(['4']);
  });
});
