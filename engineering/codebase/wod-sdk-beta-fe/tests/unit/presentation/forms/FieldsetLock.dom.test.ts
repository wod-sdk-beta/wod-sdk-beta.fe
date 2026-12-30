import { afterEach, describe, expect, it } from 'vitest';
import { h, nextTick, ref, type VNode } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import {
  CheckboxGroup,
  CheckboxField,
  Field,
  KnobInput,
  OptionTileGroupField,
  OptionTilePicker,
  RowsField,
  SortableGroup,
  SortableGroupHandle,
  SortableGroupItem,
  SwitchInput,
} from '@src/presentation/forms';
import { LegendText } from '@src/presentation/display/legendText';
import { FieldsetLayout } from '@src/presentation/layout/fieldsetLayout';
import { settle } from '../../../support/Async';

const wrappers: Array<VueWrapper> = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
});

async function render(tree: () => VNode): Promise<VueWrapper> {
  const wrapper = mount({ render: tree }, { attachTo: document.body });
  wrappers.push(wrapper);
  await settle();
  return wrapper;
}

/** Whether an element says it is locked by itself; a fieldset around it changes neither attribute. */
const saysDisabled = (element: Element): boolean =>
  element.hasAttribute('disabled') || element.getAttribute('aria-disabled') === 'true';

/** Holds one control per way the forms read their locks, each asking to stay open with its own flag. */
const controls: ReadonlyArray<readonly [name: string, control: () => VNode, part: string]> = [
  ['a field control', () => h(SwitchInput, { isDisabled: false }), 'input'],
  ['a drawn control', () => h(KnobInput, { isDisabled: false, 'aria-label': 'Gain' }), '[role=slider]'],
  ['a choice item', () => h(CheckboxField, { isDisabled: false, value: 'a', label: 'Alpha' }), 'input'],
  [
    'a choice item of a group',
    () => h(CheckboxGroup, { isDisabled: false }, () => h(CheckboxField, { value: 'a', label: 'Alpha' })),
    'input[type=checkbox]',
  ],
  [
    'an option tile of a group',
    () =>
      h(OptionTileGroupField, { label: 'Tiles', isDisabled: false }, () =>
        h(OptionTilePicker, { label: 'Wide', isSelected: false }),
      ),
    'button',
  ],
  [
    'a rows list',
    () => h(RowsField, { label: 'Links', columns: [], rows: [], isDisabled: false }, { cell: () => null }),
    'button',
  ],
  [
    'a sortable list',
    () =>
      h(SortableGroup, { isDisabled: false }, () =>
        h(SortableGroupItem, { index: 0 }, () => h(SortableGroupHandle, null, () => 'Move')),
      ),
    'button',
  ],
];

/** Holds what may sit between a disabled fieldset and a control, none of which opens it. */
const between: ReadonlyArray<readonly [name: string, wrap: (control: () => VNode) => VNode]> = [
  ['nothing', (control) => control()],
  ['an open Field', (control) => h(Field, { label: 'Name', isDisabled: false }, control)],
  ['an open fieldset', (control) => h(FieldsetLayout, { isDisabled: false }, control)],
];

describe.each(controls)('a disabled FieldsetLayout — %s', (_name, control, part) => {
  it.each(between)('stays locked through %s, whatever its own flag says', async (_between, wrap) => {
    const wrapper = await render(() => h(FieldsetLayout, { isDisabled: true }, () => wrap(control)));

    expect(saysDisabled(wrapper.get(part).element)).toBe(true);
  });

  it('is open in an open fieldset', async () => {
    const wrapper = await render(() => h(FieldsetLayout, null, control));

    expect(saysDisabled(wrapper.get(part).element)).toBe(false);
  });
});

describe('a LegendText of a disabled FieldsetLayout', () => {
  const legend = () =>
    h(LegendText, null, () => [
      h(SwitchInput, { 'aria-label': 'Turn the group on' }),
      h(KnobInput, { 'aria-label': 'Gain' }),
    ]);
  const inside = () => h(KnobInput, { 'aria-label': 'Level' });
  const locks = (wrapper: VueWrapper) =>
    ['legend input', '[aria-label=Gain]', '[aria-label=Level]'].map((part) => saysDisabled(wrapper.get(part).element));

  it('leaves its controls open, as a browser leaves those of a legend, and the rest locked', async () => {
    const wrapper = await render(() => h(FieldsetLayout, { isDisabled: true }, () => [legend(), inside()]));

    expect(locks(wrapper)).toEqual([false, false, true]);
  });

  it.each([true, false])('stays locked by a disabled fieldset further out, its own being %s', async (own) => {
    const isOuterDisabled = ref(true);
    const wrapper = await render(() =>
      h(FieldsetLayout, { isDisabled: isOuterDisabled.value }, () =>
        h(FieldsetLayout, { isDisabled: own }, () => [legend(), inside()]),
      ),
    );
    expect(locks(wrapper)).toEqual([true, true, true]);

    isOuterDisabled.value = false;
    await nextTick();
    expect(locks(wrapper)).toEqual([false, false, own]);
  });
});

describe('FieldsetLayout isDisabled', () => {
  it('sets the native attribute and follows the prop', async () => {
    const isDisabled = ref(true);
    const wrapper = await render(() =>
      h(FieldsetLayout, { isDisabled: isDisabled.value }, () => h(KnobInput, { 'aria-label': 'Gain' })),
    );
    const fieldset = wrapper.get('fieldset').element;
    const knob = wrapper.get('[role=slider]').element;
    expect([fieldset.hasAttribute('disabled'), saysDisabled(knob)]).toEqual([true, true]);

    isDisabled.value = false;
    await nextTick();
    expect([fieldset.hasAttribute('disabled'), saysDisabled(knob)]).toEqual([false, false]);
  });

  it.each([
    ['a bare attribute', ''],
    ['a bound one', true],
  ])('locks the drawn controls for a native disabled too: %s', async (_name, disabled) => {
    const wrapper = await render(() => h(FieldsetLayout, { disabled }, () => h(KnobInput, { 'aria-label': 'Gain' })));

    expect(wrapper.get('fieldset').element.hasAttribute('disabled')).toBe(true);
    expect(saysDisabled(wrapper.get('[role=slider]').element)).toBe(true);
  });
});
