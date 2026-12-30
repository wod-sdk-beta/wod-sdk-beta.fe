import { h, type Component, type VNodeChild } from 'vue';
import { Temporal } from 'temporal-polyfill';
import { ExactNumber } from '@src/foundation/numbers';
import { memoryBroker } from '@src/foundation/storage';
import * as forms from '@src/presentation/forms';

/**
 * Defines how a control carries the field's invalid state: `aria-invalid` where its role allows it, `data-invalid` on
 * the group-shaped composites and the toggle button.
 */
export type InvalidMarker = 'aria-invalid' | 'data-invalid';

/** Defines one control under test: the element that carries the field's wiring, and the value the control holds. */
interface ControlRow {
  /** The exported name, which also finds the component. */
  readonly name: keyof typeof forms;
  readonly props?: Record<string, unknown>;
  readonly children?: () => VNodeChild;
  /** The element that carries the field's wiring. */
  readonly target: string;
  readonly invalid: InvalidMarker;
  /** What makes the control required, where its role can say so: an attribute, or the description of a button. */
  readonly required?: 'required' | 'aria-required' | 'description';
  /** The parts that are each required, where the control's own element says nothing of it. */
  readonly requiredParts?: string;
  /** The group the label names, where the control carries the field's id on its first part. */
  readonly named?: string;
  /** The group the field's messages describe, where the control carries the field's id on its first part. */
  readonly described?: string;
  /** The props that give the control a value to keep. */
  readonly held: Record<string, unknown>;
  /** The texts the held value submits, or why a value with no form text submits none. */
  readonly sends: ReadonlyArray<string> | string;
  /** The text a reader types to change the value. Default `a7`. */
  readonly typed?: string;
  /** The events of a view the reader may still change while the value is locked. */
  readonly views?: ReadonlyArray<string>;
}

/** Defines one control under test, with its component. */
export interface FieldControlCase extends ControlRow {
  readonly component: Component;
}

const options = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta' },
];
const date = Temporal.PlainDate.from('2026-10-21');
const range = { start: date, end: date.add({ days: 2 }) };
const amount = ExactNumber.parse('12.5');
const text = { target: 'input', invalid: 'aria-invalid', required: 'required' } as const;
const dialogTrigger = {
  target: 'button[aria-haspopup=dialog]',
  invalid: 'aria-invalid',
  required: 'description',
} as const;
const listTrigger = { target: 'button[role=combobox]', invalid: 'aria-invalid', required: 'aria-required' } as const;
const group = { target: '[role=group]', invalid: 'data-invalid' } as const;
const slider = { target: '[role=slider]', invalid: 'aria-invalid' } as const;
const pixel = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';

/** Holds the text fields. */
const textCases: ReadonlyArray<ControlRow> = [
  { name: 'TextInput', ...text, held: { defaultValue: 'Ada' }, sends: ['Ada'] },
  { name: 'EmailInput', ...text, held: { defaultValue: 'a@b.co' }, sends: ['a@b.co'] },
  { name: 'UrlInput', ...text, held: { defaultValue: 'https://a.co' }, sends: ['https://a.co'] },
  { name: 'TelInput', ...text, held: { defaultValue: '123' }, sends: ['123'] },
  { name: 'SearchInput', ...text, held: { defaultValue: 'Ada' }, sends: ['Ada'] },
  { name: 'PasswordInput', ...text, held: { defaultValue: 'secret' }, sends: ['secret'] },
  { name: 'TextAreaInput', ...text, target: 'textarea', held: { defaultValue: 'Ada' }, sends: ['Ada'] },
  { name: 'NumberInput', ...text, held: { defaultValue: 5 }, sends: ['5'], typed: '7' },
  { name: 'MaskedInput', ...text, props: { mask: '###' }, held: { defaultValue: '123' }, sends: ['123'], typed: '456' },
  {
    name: 'EditableInput',
    ...group,
    children: () => [h(forms.EditableInputPreview), h(forms.EditableInputInput)],
    held: { defaultValue: 'Ada' },
    sends: ['Ada'],
  },
  {
    name: 'ChatComposerInput',
    ...text,
    target: 'textarea',
    held: { defaultValue: 'Ada' },
    sends: 'it is a form of its own, which emits its text',
  },
  { name: 'PercentInput', ...text, held: { defaultValue: 5 }, sends: ['5'], typed: '7' },
  { name: 'CurrencyInput', ...text, held: { defaultValue: 5 }, sends: ['5'], typed: '7' },
  {
    name: 'ExactNumberInput',
    ...text,
    held: { defaultValue: amount.ok ? amount.value : null },
    sends: ['12.5'],
    typed: '7',
  },
  {
    name: 'PhoneInput',
    ...text,
    target: 'input[type=tel]',
    required: 'aria-required',
    held: { defaultValue: '+998901234567' },
    sends: ['+998901234567'],
    typed: '901112233',
    views: ['focus', 'blur'],
  },
  {
    name: 'PinInput',
    ...text,
    named: '[role=group]',
    required: 'aria-required',
    held: { defaultValue: '1234' },
    sends: ['1234'],
    typed: '7',
  },
  {
    name: 'TagsInput',
    ...text,
    required: 'aria-required',
    held: { defaultValue: ['red', 'blue'] },
    sends: ['red', 'blue'],
  },
  {
    name: 'MentionInput',
    ...text,
    target: 'textarea',
    props: { options },
    held: { defaultValue: 'Hi' },
    sends: ['Hi'],
    typed: '@',
  },
  {
    name: 'DurationInput',
    ...text,
    named: '[role=group]',
    described: '[role=group]',
    required: undefined,
    held: { defaultValue: Temporal.Duration.from({ minutes: 90 }) },
    sends: ['PT90M'],
    typed: '7',
  },
];

/** Holds the date and time controls. */
const dateCases: ReadonlyArray<ControlRow> = [
  {
    name: 'DateInput',
    ...text,
    target: 'input[type=text]',
    held: { defaultValue: date },
    sends: ['2026-10-21'],
    typed: '2026-10-05',
  },
  {
    name: 'TimeInput',
    ...text,
    target: 'input[type=text]',
    held: { defaultValue: Temporal.PlainTime.from('09:30') },
    sends: ['09:30'],
    typed: '10:45',
  },
  {
    name: 'DateTimeInput',
    ...text,
    target: 'input[type=text]',
    held: { defaultValue: date.toPlainDateTime('09:30') },
    sends: ['2026-10-21T09:30'],
    typed: '2026-10-05 10:45',
  },
  { name: 'DatePicker', ...dialogTrigger, held: { defaultValue: date, isClearable: true }, sends: ['2026-10-21'] },
  {
    name: 'TimePicker',
    ...dialogTrigger,
    held: { defaultValue: Temporal.PlainTime.from('09:30'), isClearable: true },
    sends: ['09:30'],
  },
  {
    name: 'DateRangePicker',
    ...dialogTrigger,
    held: { defaultValue: range, isClearable: true },
    sends: ['2026-10-21', '2026-10-23'],
  },
  {
    name: 'MonthPicker',
    ...dialogTrigger,
    held: { defaultValue: Temporal.PlainYearMonth.from('2026-10'), isClearable: true },
    sends: ['2026-10'],
  },
  { name: 'YearPicker', ...dialogTrigger, held: { defaultValue: 2026, isClearable: true }, sends: ['2026'] },
  { name: 'CalendarPicker', ...group, held: { defaultValue: date }, sends: ['2026-10-21'] },
  { name: 'RangeCalendarPicker', ...group, held: { defaultValue: range }, sends: ['2026-10-21', '2026-10-23'] },
];

/** Holds the option pickers. */
const optionCases: ReadonlyArray<ControlRow> = [
  {
    name: 'ComboboxPicker',
    children: () => [
      h(forms.ComboboxPickerInput),
      h(forms.ComboboxPickerContent, null, () => [
        h(forms.ComboboxPickerItem, { value: 'a' }, () => 'Alpha'),
        h(forms.ComboboxPickerItem, { value: 'b' }, () => 'Beta'),
      ]),
    ],
    target: 'input[role=combobox]',
    invalid: 'aria-invalid',
    required: 'aria-required',
    held: { defaultValue: 'a', isClearable: true },
    sends: ['a'],
    typed: 'b',
  },
  {
    name: 'ListboxPicker',
    children: () => [
      h(forms.ListboxPickerItem, { value: 'a' }, () => 'Alpha'),
      h(forms.ListboxPickerItem, { value: 'b' }, () => 'Beta'),
    ],
    target: '[role=listbox]',
    invalid: 'aria-invalid',
    required: 'aria-required',
    held: { defaultValue: 'a' },
    sends: ['a'],
    views: ['active-change'],
  },
  {
    name: 'SelectPicker',
    ...listTrigger,
    props: { options },
    held: { defaultValue: 'a', isClearable: true },
    sends: ['a'],
  },
  {
    name: 'MultiSelectPicker',
    ...listTrigger,
    children: () => [
      h(forms.MultiSelectPickerTrigger),
      h(forms.MultiSelectPickerContent, null, () =>
        options.map((option) => h(forms.MultiSelectPickerItem, option, () => option.label)),
      ),
    ],
    held: { defaultValue: ['a'], isClearable: true },
    sends: ['a'],
  },
  {
    name: 'PillSelect',
    ...listTrigger,
    props: { label: 'Format', options },
    held: { defaultValue: 'a', isClearable: true },
    sends: ['a'],
  },
  {
    name: 'ChoicePicker',
    ...listTrigger,
    props: { choices: options, modelValue: 'a' },
    held: {},
    sends: ['a'],
  },
  {
    name: 'CountryPicker',
    ...listTrigger,
    props: { countries: ['UZ', 'KZ'] },
    held: { defaultValue: 'UZ', isClearable: true },
    sends: ['UZ'],
    typed: 'Kazakhstan',
  },
  {
    name: 'TimezonePicker',
    ...listTrigger,
    props: { timeZones: ['UTC', 'Asia/Tashkent'] },
    held: { defaultValue: 'UTC', isClearable: true },
    sends: ['UTC'],
    typed: 'Tashkent',
  },
  { name: 'FontPicker', ...listTrigger, held: { defaultValue: 'Inter' }, sends: ['Inter'], typed: 'Georgia' },
  {
    name: 'TreeSelectPicker',
    ...dialogTrigger,
    props: { options: [{ value: 'docs', label: 'Docs', children: options }] },
    held: { defaultValue: 'a', isClearable: true },
    sends: ['a'],
  },
  {
    name: 'CascaderPicker',
    ...dialogTrigger,
    props: { options: [{ value: 'docs', label: 'Docs', children: options }] },
    held: { defaultValue: ['docs', 'a'], isClearable: true },
    sends: ['docs', 'a'],
  },
  { name: 'IconPicker', ...group, held: { defaultValue: 'star' }, sends: ['star'] },
  {
    name: 'TransferPicker',
    ...group,
    props: { options },
    held: { defaultValue: ['a'] },
    sends: ['a'],
  },
];

/** Holds the choices and toggles. */
const choiceCases: ReadonlyArray<ControlRow> = [
  {
    name: 'CheckboxInput',
    ...text,
    target: 'input[type=checkbox]',
    held: { defaultValue: true, value: 'yes' },
    sends: ['yes'],
  },
  {
    name: 'SwitchInput',
    ...text,
    target: 'input[role=switch]',
    held: { defaultValue: true, value: 'yes' },
    sends: ['yes'],
  },
  {
    name: 'RadioInput',
    ...text,
    target: 'input[type=radio]',
    held: { value: 'yes' },
    sends: [],
  },
  {
    name: 'CheckboxField',
    ...text,
    target: 'input[type=checkbox]',
    held: { defaultValue: true, value: 'yes' },
    sends: ['yes'],
  },
  {
    name: 'SwitchField',
    ...text,
    target: 'input[role=switch]',
    held: { defaultValue: true, value: 'yes' },
    sends: ['yes'],
  },
  { name: 'RadioField', ...text, target: 'input[type=radio]', held: { value: 'yes' }, sends: [] },
  { name: 'ChoiceCard', ...text, target: 'input[type=radio]', held: { value: 'yes' }, sends: [] },
  {
    name: 'CheckboxGroup',
    children: () => options.map((option) => h(forms.CheckboxField, option)),
    target: 'fieldset[id]',
    invalid: 'aria-invalid',
    held: { defaultValue: ['a'] },
    sends: ['a'],
  },
  {
    name: 'RadioGroup',
    children: () => options.map((option) => h(forms.RadioField, option)),
    target: '[role=radiogroup]',
    invalid: 'aria-invalid',
    required: 'required',
    requiredParts: 'input[type=radio]',
    held: { defaultValue: 'a' },
    sends: ['a'],
  },
  {
    name: 'ToggleInput',
    children: () => 'Bold',
    target: 'button[aria-pressed]',
    invalid: 'data-invalid',
    held: { defaultValue: true, value: 'bold' },
    sends: ['bold'],
  },
  { name: 'ToggleGroup', ...group, props: { options }, held: { defaultValue: 'a' }, sends: ['a'] },
  {
    name: 'RatingPicker',
    target: '[role=radiogroup], [role=img]',
    invalid: 'aria-invalid',
    required: 'aria-required',
    held: { defaultValue: 3 },
    sends: ['3'],
  },
  {
    name: 'ReactionPicker',
    target: '[role=toolbar]',
    invalid: 'data-invalid',
    props: { emojis: ['👍', '🎉'] },
    held: { defaultValue: ['🎉'] },
    sends: ['🎉'],
  },
];

/** Holds the image and pointer controls. */
const pointerCases: ReadonlyArray<ControlRow> = [
  {
    name: 'ImageEditor',
    target: 'section[id]',
    invalid: 'data-invalid',
    props: { src: pixel, naturalWidth: 100, naturalHeight: 50 },
    held: {},
    sends: 'a recipe is an object the owner processes',
    typed: '7',
  },
  {
    name: 'ImageCropEditor',
    ...group,
    props: { src: pixel },
    held: { defaultValue: { x: 10, y: 10, width: 40, height: 40 } },
    sends: 'a crop is an object the owner processes',
  },
  { name: 'PointInput', ...slider, held: { defaultValue: { x: 0.25, y: 0.75 } }, sends: ['0.25', '0.75'] },
  {
    name: 'SliderInput',
    ...text,
    target: 'input[type=range]',
    held: { defaultValue: 40 },
    sends: ['40'],
    typed: '70',
  },
  { name: 'RangeSliderInput', ...group, held: { defaultValue: [20, 80] }, sends: ['20', '80'] },
  { name: 'KnobInput', ...slider, held: { defaultValue: 0.4 }, sends: ['0.4'] },
  { name: 'ColorSliderInput', ...slider, held: { defaultValue: 120 }, sends: ['120'] },
  {
    name: 'ColorArea',
    ...group,
    held: { defaultSaturation: 0.25, defaultValue: 0.75 },
    sends: ['0.25', '0.75'],
  },
  { name: 'ColorWheelInput', ...slider, held: { defaultValue: 120 }, sends: ['120'] },
  {
    name: 'ColorInput',
    ...text,
    target: 'input[type=text]',
    held: { defaultValue: '#336699' },
    sends: ['#336699'],
    typed: '#00ff00',
  },
  {
    name: 'ColorPicker',
    ...dialogTrigger,
    required: undefined,
    held: { defaultValue: '#336699' },
    sends: ['#336699'],
    typed: '#00ff00',
  },
  {
    name: 'ColorSwatchPicker',
    ...group,
    props: { colors: ['#ff0000', '#00ff00'] },
    held: { defaultValue: '#ff0000' },
    sends: ['#ff0000'],
  },
  {
    name: 'GradientPicker',
    ...group,
    held: {},
    sends: ['linear-gradient(90deg, #3b82f6 0%, #a855f7 100%)'],
    typed: '7',
  },
  {
    name: 'SignatureInput',
    target: 'canvas[role=img]',
    invalid: 'aria-invalid',
    held: { defaultValue: pixel },
    sends: [pixel],
  },
];

/** Holds the editors and emoji controls. */
const editorCases: ReadonlyArray<ControlRow> = [
  {
    name: 'AddressEditor',
    ...group,
    held: { defaultValue: { country: 'US', line1: '1 Main', city: 'Austin', region: 'TX', postalCode: '78701' } },
    sends: ['US', '1 Main', '', 'Austin', 'TX', '78701'],
  },
  { name: 'CodeEditor', ...text, target: 'textarea', held: { defaultValue: 'let a' }, sends: ['let a'] },
  {
    name: 'CronInput',
    ...text,
    target: 'input:not([type=hidden])',
    held: { defaultValue: '0 9 * * 1' },
    sends: ['0 9 * * 1'],
    typed: '0 8 * * 1',
  },
  {
    name: 'EmojiPicker',
    ...group,
    props: { storage: memoryBroker() },
    held: {},
    sends: 'its value is a catalogue entry',
  },
  {
    name: 'EmojiPickerPopover',
    ...dialogTrigger,
    required: undefined,
    props: { storage: memoryBroker() },
    held: {},
    sends: 'its value is a catalogue entry',
  },
  { name: 'EmojiSizePicker', ...group, props: { glyph: '\u{1F600}' }, held: {}, sends: 'its value is a size' },
  {
    name: 'FilePicker',
    target: 'button',
    invalid: 'aria-invalid',
    required: 'description',
    held: {},
    sends: 'it holds a pick under its name, and holds none here',
  },
  {
    name: 'FileUploadPicker',
    target: '[role=button]',
    invalid: 'data-invalid',
    required: 'description',
    held: {},
    sends: 'the owner takes the files, and the native input is emptied after a pick',
  },
  {
    name: 'JsonEditor',
    target: '[role=tree]',
    invalid: 'aria-invalid',
    held: { defaultValue: { name: 'Ada' } },
    sends: ['{"name":"Ada"}'],
    typed: '{"name":"Bob"}',
    views: ['update:mode'],
  },
  {
    name: 'KeyboardShortcutPicker',
    target: 'button[aria-pressed]',
    invalid: 'aria-invalid',
    held: { defaultValue: ['Ctrl', 'K'] },
    sends: ['Ctrl+K'],
  },
  {
    name: 'MarkdownEditor',
    ...text,
    target: 'textarea',
    held: { defaultValue: 'Ada' },
    sends: ['Ada'],
    views: ['update:view'],
  },
  {
    name: 'RecurrenceEditor',
    ...group,
    held: { defaultValue: { freq: 'DAILY', interval: 2 } },
    sends: ['RRULE:FREQ=DAILY;INTERVAL=2'],
    typed: '7',
  },
  {
    name: 'DataGridEditor',
    target: 'table[role=grid]',
    invalid: 'data-invalid',
    props: {
      columns: [{ key: 'name', header: 'Name', accessor: (row: { name: string }) => row.name }],
      rows: [{ name: 'Ada' }],
      getKey: (row: { name: string }) => row.name,
    },
    held: {},
    sends: 'the owner holds the rows',
  },
  {
    name: 'NodeEditor',
    ...group,
    props: { nodes: [{ id: 'n1', x: 0, y: 0 }] },
    held: {},
    sends: 'the owner holds the nodes',
  },
];

/** Holds every control of a form, one list per family. */
export const fieldControlCases: ReadonlyArray<FieldControlCase> = [
  ...textCases,
  ...dateCases,
  ...optionCases,
  ...choiceCases,
  ...pointerCases,
  ...editorCases,
].map((row) => ({ ...row, component: forms[row.name] as Component }));
