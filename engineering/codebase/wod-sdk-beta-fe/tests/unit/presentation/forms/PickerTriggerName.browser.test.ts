import { afterEach, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type VNode } from 'vue';
import { Temporal } from 'temporal-polyfill';
import { EmojiCategory } from '@src/domain/emoji';
import { memoryBroker } from '@src/foundation/storage';
import {
  CascaderPicker,
  ColorPicker,
  ColorPickerTriggerVariant,
  DatePicker,
  DateRangePicker,
  EmojiPickerPopover,
  Field,
  MonthPicker,
  TimePicker,
  TreeSelectPicker,
  YearPicker,
} from '@src/presentation/forms';
import { settle } from '../../../support/Async';
import '@src/index.css';

/* The accessible name is the engine's own computation: the label, then what the trigger shows. */

let wrapper: VueWrapper | undefined;
afterEach(() => wrapper?.unmount());

const date = Temporal.PlainDate.from('2026-10-21');
const options = [{ value: 'docs', label: 'Docs', children: [{ value: 'a', label: 'Alpha' }] }];

/** Holds every picker that draws `PickerTrigger`, with a value and what of it the name must say. */
const pickers: ReadonlyArray<readonly [name: string, picker: () => VNode, value: RegExp]> = [
  ['DatePicker', () => h(DatePicker, { defaultValue: date }), /21.*2026|2026.*21/],
  ['DateRangePicker', () => h(DateRangePicker, { defaultValue: { start: date, end: date } }), /21.*2026|2026.*21/],
  ['TimePicker', () => h(TimePicker, { defaultValue: Temporal.PlainTime.from('09:30') }), /9:30/],
  ['MonthPicker', () => h(MonthPicker, { defaultValue: Temporal.PlainYearMonth.from('2026-10') }), /oct.*2026/i],
  ['YearPicker', () => h(YearPicker, { defaultValue: 2026 }), /2026/],
  ['TreeSelectPicker', () => h(TreeSelectPicker, { options, defaultValue: 'a' }), /Alpha/],
  ['CascaderPicker', () => h(CascaderPicker, { options, defaultValue: ['docs', 'a'] }), /Docs.*Alpha/],
  [
    'EmojiPickerPopover',
    () =>
      h(EmojiPickerPopover, {
        storage: memoryBroker(),
        modelValue: { glyph: '\u{1F389}', label: 'party popper', tags: [], category: EmojiCategory.SmileysPeople },
      }),
    /\u{1F389}/u,
  ],
  ['ColorPicker', () => h(ColorPicker, { defaultValue: '#336699' }), /#336699/i],
  [
    'ColorPicker as a swatch',
    () => h(ColorPicker, { defaultValue: '#336699', triggerVariant: ColorPickerTriggerVariant.Swatch }),
    /#336699/i,
  ],
  [
    'ColorPicker as its value',
    () => h(ColorPicker, { defaultValue: '#336699', triggerVariant: ColorPickerTriggerVariant.Value }),
    /#336699/i,
  ],
];

it.each(pickers)('%s is named by the Field label and its value', async (_name, picker, value) => {
  wrapper = mount({ render: () => h(Field, { label: 'Birthday' }, picker) }, { attachTo: document.body });
  await settle();
  const trigger = page.elementLocator(wrapper.element.querySelector('button[aria-haspopup=dialog]')!);

  await expect.element(trigger).toHaveAccessibleName(new RegExp(`^Birthday .*(?:${value.source})`, 'iu'));
});
