import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, nextTick, type Component, type VNode } from 'vue';
import { Field } from '@src/presentation/forms';
import { ColorPicker, ColorPickerTriggerVariant } from '@src/presentation/forms/colorPicker';
import { FileUploadPicker } from '@src/presentation/forms/fileUploadPicker';
import {
  MultiSelectPicker,
  MultiSelectPickerContent,
  MultiSelectPickerItem,
  MultiSelectPickerTrigger,
} from '@src/presentation/forms/multiSelectPicker';
import {
  SelectPicker,
  SelectPickerContent,
  SelectPickerItem,
  SelectPickerTrigger,
  SelectPickerValue,
} from '@src/presentation/forms/selectPicker';
import { ariaViolations } from '../../../support/AriaValidity';
import { formsCases } from './FormsCases';

/*
 * Every public form control that takes `isReadOnly` renders valid ARIA, normal and read-only alike: each attribute is
 * allowed on its role, each value resolves, and every required part and name is present. A read-only state belongs on
 * a role that allows `aria-readonly`; a `button` or a `group` that carries it fails here. The ARIA rules read the DOM,
 * not the layout, so the sweep runs in the DOM project instead of loading every control into a real browser.
 */

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

/** Reports whether a component declares the prop, whether its props are an array or an options object. */
function declares(component: Component, prop: string): boolean {
  const props = (component as { props?: unknown }).props;
  if (Array.isArray(props)) return props.includes(prop);
  return typeof props === 'object' && props !== null && prop in props;
}

/** Builds one instance of a control; the read-only one of the pair also takes the flag itself. */
type Make = (flags: { readonly isReadOnly?: boolean }) => VNode;

/* `ListboxPicker` mounts here with no options, which is a required-children violation unrelated to read-only. */
const EmptyFixtures = new Set(['ListboxPicker']);

const readOnlyCases: ReadonlyArray<readonly [string, Make]> = formsCases
  .filter(
    (probe) => declares(probe.component, 'isReadOnly') && probe.wrap === undefined && !EmptyFixtures.has(probe.name),
  )
  .map((probe) => [
    probe.name,
    (flags) => h(probe.component, { ...probe.props, ...flags }, probe.slot ? { default: () => 'Probe' } : undefined),
  ]);

/** A color picker with one of its two bare triggers. */
const colorTrigger =
  (triggerVariant: ColorPickerTriggerVariant): Make =>
  (flags) =>
    h(ColorPicker, { 'aria-label': 'Color', triggerVariant, defaultValue: '#336699', ...flags });

/* The shared fixtures mount a compound picker with no trigger to judge, and a picker with its default parts only. */
const composedCases: ReadonlyArray<readonly [string, Make]> = [
  [
    'SelectPicker with its trigger',
    (flags) =>
      h(SelectPicker as Component, { defaultValue: 'a', ...flags }, () => [
        h(SelectPickerTrigger, { 'aria-label': 'Kind' }, () => h(SelectPickerValue)),
        h(SelectPickerContent, null, () => h(SelectPickerItem, { value: 'a', label: 'All' })),
      ]),
  ],
  [
    'MultiSelectPicker with its trigger',
    (flags) =>
      h(MultiSelectPicker as Component, { defaultValue: ['a'], ...flags }, () => [
        h(MultiSelectPickerTrigger, { 'aria-label': 'Kinds' }),
        h(MultiSelectPickerContent, null, () => h(MultiSelectPickerItem, { value: 'a', label: 'All' })),
      ]),
  ],
  ['ColorPicker with its value trigger', colorTrigger(ColorPickerTriggerVariant.Value)],
  ['ColorPicker with its swatch trigger', colorTrigger(ColorPickerTriggerVariant.Swatch)],
  [
    'ColorPicker with a custom trigger',
    (flags) =>
      h(ColorPicker, { defaultValue: '#336699', ...flags }, { trigger: () => h('button', { type: 'button' }, 'Pick') }),
  ],
  ['FileUploadPicker with its own drop zone', (flags) => h(FileUploadPicker, { ...flags })],
];

/** Mounts a normal control and a read-only one, each through its `Field`, and returns their container. */
async function mountPair(make: Make): Promise<Element> {
  wrapper = mount(
    {
      render: () =>
        h('div', [
          h(Field, { label: 'Normal' }, () => make({})),
          h(Field, { label: 'Read only', isReadOnly: true }, () => make({ isReadOnly: true })),
        ]),
    },
    { attachTo: document.body },
  );
  await nextTick();
  await nextTick();
  return wrapper.element;
}

describe('read-only form controls', () => {
  it('covers the controls that take isReadOnly', () => {
    expect(readOnlyCases.length).toBeGreaterThan(40);
    // The pickers whose ARIA the browser suite leaves to this sweep.
    expect(readOnlyCases.map(([name]) => name)).toEqual(
      expect.arrayContaining([
        'CascaderPicker',
        'ColorPicker',
        'ColorSwatchPicker',
        'DatePicker',
        'DateRangePicker',
        'EmojiPickerPopover',
        'FilePicker',
        'FileUploadPicker',
        'FontPicker',
        'GradientPicker',
        'IconPicker',
        'KeyboardShortcutPicker',
        'MonthPicker',
        'RadioInput',
        'TimePicker',
        'TreeSelectPicker',
        'YearPicker',
      ]),
    );
  });

  it.each(readOnlyCases)('%s renders valid ARIA', async (_name, make) => {
    expect(await ariaViolations(await mountPair(make))).toEqual([]);
  });

  it.each(composedCases)('%s renders valid ARIA', async (_name, make) => {
    const root = await mountPair(make);
    expect(root.querySelectorAll('button, [role=button]').length, 'a trigger per instance').toBeGreaterThanOrEqual(2);
    expect(await ariaViolations(root)).toEqual([]);
  });

  it('rejects an aria-readonly on a button, the mistake this sweep guards against', async () => {
    wrapper = mount(
      { render: () => h('div', [h('button', { type: 'button', 'aria-readonly': 'true' }, 'Day')]) },
      { attachTo: document.body },
    );
    await nextTick();
    expect((await ariaViolations(wrapper.element)).join('\n')).toContain('aria-allowed-attr');
  });
});
