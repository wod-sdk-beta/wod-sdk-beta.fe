import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, type Component, type VNode, type VNodeChild } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import {
  CalendarPicker,
  CheckboxInput,
  ChatComposerInput,
  ComboboxPicker,
  ColorInput,
  ComboboxPickerInput,
  DataGridEditor,
  DateInput,
  DatePicker,
  DateRangePicker,
  DateTimeInput,
  EditableInput,
  EmailInput,
  EmojiPicker,
  EmojiPickerPopover,
  EmojiSizePicker,
  Field,
  ImageCropEditor,
  ImageEditor,
  ListboxPicker,
  MaskedInput,
  MultiSelectPicker,
  MultiSelectPickerContent,
  MultiSelectPickerItem,
  MultiSelectPickerTrigger,
  NodeEditor,
  NumberInput,
  OptionTilePicker,
  PasswordInput,
  PillSelect,
  RadioInput,
  RangeCalendarPicker,
  SearchInput,
  SegmentedPicker,
  SelectPicker,
  SelectPickerContent,
  SelectPickerItem,
  SelectPickerTrigger,
  SwitchInput,
  TelInput,
  TextAreaInput,
  TextInput,
  TimeInput,
  ToggleGroup,
  ToggleInput,
  TransferPicker,
  UrlInput,
} from '@src/presentation/forms';
import { memoryStorageBroker } from '@src/foundation/storage';
import type { SmokeCase } from '../../../support/Smoke';
import { formsCases } from './FormsCases';

/**
 * How a control carries the field's invalid state: `aria-invalid` where its role allows it, `data-invalid` on the
 * group-shaped composites and the toggle button (`aria-invalid` is not allowed on a `group` or a button).
 */
type InvalidMarker = 'aria-invalid' | 'data-invalid';

interface Case {
  readonly name: string;
  readonly component: Component;
  readonly props?: Record<string, unknown>;
  readonly children?: () => VNodeChild;
  /** The element that carries the field's wiring. */
  readonly target: string;
  readonly invalid: InvalidMarker;
  /** The attribute that makes the control required, if its element can carry one. */
  readonly required?: 'required' | 'aria-required';
}

const toggleOptions = {
  options: [
    { value: 'a', label: 'Alpha' },
    { value: 'b', label: 'Beta' },
  ],
};

const cases: ReadonlyArray<Case> = [
  { name: 'TextInput', component: TextInput, target: 'input', invalid: 'aria-invalid', required: 'required' },
  { name: 'EmailInput', component: EmailInput, target: 'input', invalid: 'aria-invalid', required: 'required' },
  { name: 'UrlInput', component: UrlInput, target: 'input', invalid: 'aria-invalid', required: 'required' },
  { name: 'TelInput', component: TelInput, target: 'input', invalid: 'aria-invalid', required: 'required' },
  { name: 'SearchInput', component: SearchInput, target: 'input', invalid: 'aria-invalid', required: 'required' },
  { name: 'PasswordInput', component: PasswordInput, target: 'input', invalid: 'aria-invalid', required: 'required' },
  {
    name: 'TextAreaInput',
    component: TextAreaInput,
    target: 'textarea',
    invalid: 'aria-invalid',
    required: 'required',
  },
  { name: 'NumberInput', component: NumberInput, target: 'input', invalid: 'aria-invalid', required: 'required' },
  {
    name: 'MaskedInput',
    component: MaskedInput,
    props: { mask: '###' },
    target: 'input',
    invalid: 'aria-invalid',
    required: 'required',
  },
  {
    name: 'DateInput',
    component: DateInput,
    target: 'input[type=text]',
    invalid: 'aria-invalid',
    required: 'required',
  },
  {
    name: 'TimeInput',
    component: TimeInput,
    target: 'input[type=text]',
    invalid: 'aria-invalid',
    required: 'required',
  },
  {
    name: 'DateTimeInput',
    component: DateTimeInput,
    target: 'input[type=text]',
    invalid: 'aria-invalid',
    required: 'required',
  },
  { name: 'CheckboxInput', component: CheckboxInput, target: 'input[type=checkbox]', invalid: 'aria-invalid' },
  {
    name: 'SwitchInput',
    component: SwitchInput,
    target: 'input[role=switch]',
    invalid: 'aria-invalid',
    required: 'required',
  },
  {
    name: 'RadioInput',
    component: RadioInput,
    target: 'input[type=radio]',
    invalid: 'aria-invalid',
    required: 'required',
  },
  {
    name: 'ComboboxPicker',
    component: ComboboxPicker,
    children: () => h(ComboboxPickerInput),
    target: 'input[role=combobox]',
    invalid: 'aria-invalid',
    required: 'aria-required',
  },
  {
    name: 'ListboxPicker',
    component: ListboxPicker,
    target: '[role=listbox]',
    invalid: 'aria-invalid',
    required: 'aria-required',
  },
  {
    name: 'ToggleInput',
    component: ToggleInput,
    children: () => 'Bold',
    target: 'button[aria-pressed]',
    invalid: 'data-invalid',
  },
  {
    name: 'SelectPicker',
    component: SelectPicker as unknown as Component,
    children: () => h(SelectPickerTrigger),
    target: 'button[role=combobox]',
    invalid: 'aria-invalid',
  },
  {
    name: 'MultiSelectPicker',
    component: MultiSelectPicker,
    children: () => h(MultiSelectPickerTrigger),
    target: 'button[role=combobox]',
    invalid: 'aria-invalid',
  },
  { name: 'CalendarPicker', component: CalendarPicker, target: '[role=group][id]', invalid: 'data-invalid' },
  { name: 'RangeCalendarPicker', component: RangeCalendarPicker, target: '[role=group][id]', invalid: 'data-invalid' },
  { name: 'EditableInput', component: EditableInput, target: '[role=group][id]', invalid: 'data-invalid' },
  {
    name: 'TransferPicker',
    component: TransferPicker,
    props: { options: [{ key: 'a', label: 'Alpha' }] },
    target: '[role=group][id]',
    invalid: 'data-invalid',
  },
  {
    name: 'ImageEditor',
    component: ImageEditor,
    props: { src: 'data:image/png;base64,', naturalWidth: 100, naturalHeight: 50 },
    target: 'section[id]',
    invalid: 'data-invalid',
  },
  {
    name: 'ToggleGroup',
    component: ToggleGroup as unknown as Component,
    props: toggleOptions,
    target: '[role=group][id]',
    invalid: 'data-invalid',
  },
  {
    name: 'SegmentedPicker',
    component: SegmentedPicker as unknown as Component,
    props: toggleOptions,
    target: '[role=group][id]',
    invalid: 'data-invalid',
  },
  {
    name: 'PillSelect',
    component: PillSelect,
    props: { label: 'Format', options: [{ value: 'fair', label: 'Fair' }] },
    target: 'button[role=combobox]',
    invalid: 'aria-invalid',
    required: 'aria-required',
  },
  {
    name: 'EmojiSizePicker',
    component: EmojiSizePicker,
    props: { glyph: '\u{1F600}' },
    target: '[role=group][id]',
    invalid: 'data-invalid',
  },
  {
    name: 'ChatComposerInput',
    component: ChatComposerInput,
    target: 'textarea',
    invalid: 'aria-invalid',
    required: 'required',
  },
  {
    name: 'ImageCropEditor',
    component: ImageCropEditor,
    props: { src: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' },
    target: '[role=group][id]',
    invalid: 'data-invalid',
  },
  {
    name: 'DataGridEditor',
    component: DataGridEditor,
    props: {
      columns: [{ key: 'name', header: 'Name', accessor: (row: { name: string }) => row.name }],
      rows: [{ name: 'Ada' }],
      rowKey: (row: { name: string }) => row.name,
    },
    target: '[role=group][id]',
    invalid: 'data-invalid',
  },
  {
    name: 'NodeEditor',
    component: NodeEditor,
    props: { nodes: [{ id: 'n1', x: 0, y: 0 }] },
    target: '[role=group][id]',
    invalid: 'data-invalid',
  },
];

const wrappers: VueWrapper[] = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
});

async function mountInField(entry: Case, fieldProps: Record<string, unknown>): Promise<VueWrapper> {
  const wrapper = mount(
    {
      render: () =>
        h(Field, { label: 'Name', ...fieldProps }, () =>
          h(entry.component, entry.props ?? {}, entry.children ? { default: entry.children } : undefined),
        ),
    },
    { attachTo: document.body },
  );
  wrappers.push(wrapper);
  /* Helper and error chrome register on mount; `describedBy` resolves one flush later. */
  await nextTick();
  await nextTick();
  return wrapper;
}

function describedText(wrapper: VueWrapper, target: Element): string {
  return (target.getAttribute('aria-describedby') ?? '')
    .split(/\s+/)
    .filter(Boolean)
    .map((id) => wrapper.element.querySelector(`[id="${id}"]`)?.textContent ?? '')
    .join(' ');
}

/** The elements a `<label for>` can name: any other element needs `aria-labelledby`. */
const LabelableTags: ReadonlySet<string> = new Set([
  'BUTTON',
  'INPUT',
  'METER',
  'OUTPUT',
  'PROGRESS',
  'SELECT',
  'TEXTAREA',
]);

function isNativelyLabelable(element: Element): boolean {
  return (
    LabelableTags.has(element.tagName) && !(element.tagName === 'INPUT' && element.getAttribute('type') === 'hidden')
  );
}

/**
 * The label names the carrier: through `for` and the carrier's id when the element is natively labelable, and always
 * through `aria-labelledby` when it is not (a `div[role=group]`, a `section`), where `for` names nothing.
 */
function expectNamedByLabel(name: string, label: Element | null, target: Element): void {
  const labelFor = label?.getAttribute('for');
  const labelledBy = target.getAttribute('aria-labelledby')?.split(/\s+/) ?? [];
  const byLabelledBy = Boolean(label?.id && labelledBy.includes(label.id));
  if (isNativelyLabelable(target)) {
    const byFor = labelFor !== null && labelFor !== undefined && target.id === labelFor;
    expect(byFor || byLabelledBy, `${name}: the label points at nothing`).toBe(true);
  } else {
    expect(byLabelledBy, `${name}: a <${target.tagName.toLowerCase()}> has no aria-labelledby to the label`).toBe(true);
  }
}

describe.each(cases)('Field wiring — $name', (entry) => {
  it('names the control from the label', async () => {
    const wrapper = await mountInField(entry, { helper: 'Used on receipts' });
    const target = wrapper.element.querySelector(entry.target);
    expect(target, `${entry.name} rendered no \`${entry.target}\``).not.toBeNull();

    expectNamedByLabel(entry.name, wrapper.element.querySelector('label'), target!);
  });

  it('describes the control with the helper text, and is not invalid', async () => {
    const wrapper = await mountInField(entry, { helper: 'Used on receipts' });
    const target = wrapper.element.querySelector(entry.target)!;

    expect(describedText(wrapper, target), `${entry.name}: helper text is not announced`).toContain('Used on receipts');
    expect(target.getAttribute('aria-invalid')).toBeNull();
    expect(target.hasAttribute('data-invalid')).toBe(false);
  });

  it('marks the control invalid and describes it with the error text', async () => {
    const wrapper = await mountInField(entry, { helper: 'Used on receipts', error: 'Enter a name' });
    const target = wrapper.element.querySelector(entry.target)!;

    expect(describedText(wrapper, target), `${entry.name}: error text is not announced`).toContain('Enter a name');
    if (entry.invalid === 'aria-invalid') expect(target.getAttribute('aria-invalid')).toBe('true');
    if (entry.invalid === 'data-invalid') expect(target.hasAttribute('data-invalid')).toBe(true);
  });

  it('puts the field id on one element only', async () => {
    const wrapper = await mountInField(entry, { helper: 'Used on receipts' });
    const id = wrapper.element.querySelector('label')!.getAttribute('for')!;

    expect(document.querySelectorAll(`[id="${id}"]`), `${entry.name}: the field id repeats`).toHaveLength(1);
  });

  it('passes the required flag on where the element can carry it', async () => {
    const wrapper = await mountInField(entry, { isRequired: true });
    const target = wrapper.element.querySelector(entry.target)!;

    if (entry.required === 'required') expect(target.hasAttribute('required')).toBe(true);
    if (entry.required === 'aria-required') expect(target.getAttribute('aria-required')).toBe('true');
  });
});

/** A host picker that claims the field's wiring for its own element, and the control it embeds. */
interface HostCase {
  readonly name: string;
  readonly render: () => VNode;
  /** The selector of the button that opens the host's popover, when it has one. */
  readonly openWith?: (fieldId: string) => string;
  /** The control the host embeds, which must stay unwired. */
  readonly embedded: string;
  /** How many elements carry the field id: the host's own element, or none when a tile is not the field's control. */
  readonly carriers: number;
  /** The embedded control that would take the field's wiring if the host did not claim it. */
  readonly unwired?: string;
}

const listItem = (): VNode[] => [
  h(SelectPickerTrigger),
  h(SelectPickerContent, null, () => h(SelectPickerItem, { itemKey: 'a', value: 'a', label: 'Alpha' })),
];

const hosts: ReadonlyArray<HostCase> = [
  {
    name: 'SelectPicker',
    render: () => h(SelectPicker, { defaultOpen: true }, { default: listItem }),
    embedded: '[role=listbox]',
    carriers: 1,
    unwired: '[role=listbox]',
  },
  {
    name: 'MultiSelectPicker',
    render: () =>
      h(MultiSelectPicker, { defaultOpen: true }, () => [
        h(MultiSelectPickerTrigger),
        h(MultiSelectPickerContent, null, () =>
          h(MultiSelectPickerItem, { value: 'a', label: 'Alpha' }, () => 'Alpha'),
        ),
      ]),
    embedded: '[role=listbox]',
    carriers: 1,
    unwired: '[role=listbox]',
  },
  {
    name: 'DatePicker',
    render: () => h(DatePicker),
    openWith: (id) => `[id="${id}"]`,
    embedded: '[data-date]',
    carriers: 1,
  },
  {
    name: 'DateRangePicker',
    render: () => h(DateRangePicker),
    openWith: (id) => `[id="${id}"]`,
    embedded: '[data-date]',
    carriers: 1,
  },
  {
    name: 'DateInput',
    render: () => h(DateInput),
    openWith: () => 'button[aria-label="Choose date"]',
    embedded: '[data-date]',
    carriers: 1,
  },
  {
    name: 'DateTimeInput',
    render: () => h(DateTimeInput),
    openWith: () => 'button[aria-label="Choose date and time"]',
    embedded: '[data-date]',
    carriers: 1,
  },
  {
    name: 'OptionTilePicker',
    render: () =>
      h(
        'div',
        [1, 2, 3].map((n) => h(OptionTilePicker, { label: `Option ${n}`, selected: false })),
      ),
    embedded: 'button[aria-pressed]',
    carriers: 0,
  },
  {
    name: 'EmojiPicker',
    render: () => h(EmojiPicker, { storage: memoryStorageBroker() }),
    embedded: 'button[aria-pressed]',
    carriers: 1,
    unwired: 'input[type=search]',
  },
];

async function settle(): Promise<void> {
  for (let tick = 0; tick < 4; tick += 1) await nextTick();
  const at = Date.now();
  while (Date.now() === at) await Promise.resolve();
}

describe('Field wiring — a host claims the field for the control it embeds', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(hosts)('$name leaves the control it embeds unwired', async (host) => {
    const wrapper = mount(
      {
        render: () => h(Field, { label: 'When', helper: 'Hint', error: 'Pick one', isRequired: true }, host.render),
      },
      { attachTo: document.body },
    );
    wrappers.push(wrapper);
    await settle();
    const id = wrapper.element.querySelector('label')!.getAttribute('for')!;
    if (host.openWith !== undefined) {
      document.querySelector<HTMLElement>(host.openWith(id))!.click();
      await settle();
    }

    expect(
      document.querySelectorAll(host.embedded).length,
      `${host.name} rendered no embedded control`,
    ).toBeGreaterThan(0);
    expect(
      document.querySelectorAll(`[id="${id}"]`),
      `${host.name}: the field id is on the wrong elements`,
    ).toHaveLength(host.carriers);

    if (host.unwired === undefined) return;
    const inner = document.querySelector(host.unwired);
    expect(inner, `${host.name}: no \`${host.unwired}\` to check`).not.toBeNull();
    expect(inner!.id, `${host.name}: the embedded control took the field id`).not.toBe(id);
    for (const name of [
      'aria-labelledby',
      'aria-describedby',
      'aria-invalid',
      'aria-required',
      'data-invalid',
      'required',
    ]) {
      expect(inner!.hasAttribute(name), `${host.name}: the embedded control took the field's ${name}`).toBe(false);
    }
  });

  it('keeps a single wiring when a ListboxPicker is hosted by a picker', async () => {
    const wrapper = mount(
      {
        render: () =>
          h(Field, { label: 'Fruit' }, () => h(TransferPicker, { options: [{ key: 'a', label: 'Alpha' }] })),
      },
      { attachTo: document.body },
    );
    wrappers.push(wrapper);
    await nextTick();

    const id = wrapper.element.querySelector('label')?.getAttribute('for');
    expect(document.querySelectorAll(`[id="${id}"]`), 'the field id is on more than one element').toHaveLength(1);
  });
});

describe('Field wiring — a consumer attribute wins', () => {
  it('keeps an explicit aria-describedby on SwitchInput beside the field description', async () => {
    const wrapper = mount(
      {
        render: () =>
          h(Field, { label: 'Notify', helper: 'Weekly' }, () => h(SwitchInput, { 'aria-describedby': 'extra' })),
      },
      { attachTo: document.body },
    );
    wrappers.push(wrapper);
    await nextTick();
    await nextTick();

    const ids = wrapper.get('input').attributes('aria-describedby')?.split(/\s+/) ?? [];
    expect(ids).toContain('extra');
    expect(ids.length, 'the field description is missing').toBeGreaterThan(1);
  });
});

describe("Field wiring — EmojiPicker keeps the field's disabled and read-only state for its inner controls", () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function mountPicker(fieldProps: Record<string, unknown>): Promise<void> {
    const wrapper = mount(
      {
        render: () =>
          h(Field, { label: 'Mood', ...fieldProps }, () => h(EmojiPicker, { storage: memoryStorageBroker() })),
      },
      { attachTo: document.body },
    );
    wrappers.push(wrapper);
    await settle();
  }

  it('disables the search input and the None button inside a disabled Field', async () => {
    await mountPicker({ isDisabled: true });

    expect(document.querySelector<HTMLInputElement>('input[type=search]')!.disabled).toBe(true);
    const none = Array.from(document.querySelectorAll('button')).find(
      (button) => button.textContent?.trim() === 'None',
    );
    expect((none as HTMLButtonElement).disabled).toBe(true);
  });

  it('makes the search input read-only inside a read-only Field', async () => {
    await mountPicker({ isReadOnly: true });

    expect(document.querySelector<HTMLInputElement>('input[type=search]')!.readOnly).toBe(true);
  });

  it('is editable inside a plain Field', async () => {
    await mountPicker({});

    const search = document.querySelector<HTMLInputElement>('input[type=search]')!;
    expect(search.disabled).toBe(false);
    expect(search.readOnly).toBe(false);
  });

  it.each([
    ['its own isReadOnly', { isReadOnly: true }, {}],
    ['a read-only Field', {}, { isReadOnly: true }],
  ])('makes the search input in the opened popover read-only through %s', async (_name, popoverProps, fieldProps) => {
    const wrapper = mount(
      {
        render: () =>
          h(Field, { label: 'Mood', ...fieldProps }, () =>
            h(EmojiPickerPopover, { storage: memoryStorageBroker(), defaultOpen: true, ...popoverProps }),
          ),
      },
      { attachTo: document.body },
    );
    wrappers.push(wrapper);
    await settle();

    const search = document.querySelector<HTMLInputElement>('[role=dialog] input[type=search]');
    expect(search, 'the popover panel rendered no search input').not.toBeNull();
    expect(search!.readOnly).toBe(true);
  });
});

describe('Field wiring — ImageEditor keeps its inner controls out of the field', () => {
  it('puts the id, description and invalid state on the section; its number inputs and checkboxes take none', async () => {
    const entry = cases.find((candidate) => candidate.name === 'ImageEditor')!;
    const wrapper = await mountInField(entry, { helper: 'Used on receipts', error: 'Enter a name', isRequired: true });
    const id = wrapper.element.querySelector('label')!.getAttribute('for')!;

    const carriers = document.querySelectorAll(`[id="${id}"]`);
    expect(carriers, 'the field id repeats inside ImageEditor').toHaveLength(1);
    expect(carriers[0]!.tagName).toBe('SECTION');

    const inner = Array.from(carriers[0]!.querySelectorAll('input:not([type=hidden])'));
    expect(inner.filter((control) => control.getAttribute('type') === 'checkbox')).toHaveLength(2);
    expect(inner.length, 'the three number inputs and two checkboxes').toBe(5);
    for (const control of inner) {
      expect(control.getAttribute('aria-describedby'), 'an inner control is described by the field').toBeNull();
      expect(control.getAttribute('aria-invalid'), 'an inner control is marked invalid by the field').toBeNull();
      expect(control.hasAttribute('required'), 'an inner control is required by the field').toBe(false);
    }
  });
});

describe("Field wiring — ImageEditor keeps the field's disabled and read-only state for its inner controls", () => {
  const imageEditor = (): Case => cases.find((candidate) => candidate.name === 'ImageEditor')!;
  const innerControls = (): HTMLInputElement[] =>
    Array.from(document.querySelectorAll<HTMLInputElement>('section[id] input:not([type=hidden])'));

  it('disables every inner control inside a disabled Field', async () => {
    await mountInField(imageEditor(), { isDisabled: true });

    const inner = innerControls();
    expect(inner.length, 'the three number inputs and two checkboxes').toBe(5);
    for (const control of inner) expect(control.disabled, 'an inner control stayed enabled').toBe(true);
  });

  it('makes the number inputs read-only inside a read-only Field', async () => {
    await mountInField(imageEditor(), { isReadOnly: true });

    const numbers = innerControls().filter((control) => control.getAttribute('type') !== 'checkbox');
    expect(numbers.length).toBe(3);
    for (const control of numbers) expect(control.readOnly, 'a number input stayed editable').toBe(true);
  });
});

/** The 13 controls with a `state` prop: a standalone `state="invalid"` must reach assistive technology (FE3-06). */
const stateControls: ReadonlyArray<Case> = [
  ...cases.filter((entry) =>
    [
      'TextInput',
      'EmailInput',
      'UrlInput',
      'TelInput',
      'SearchInput',
      'PasswordInput',
      'TextAreaInput',
      'NumberInput',
      'MaskedInput',
      'DateInput',
      'TimeInput',
      'DateTimeInput',
    ].includes(entry.name),
  ),
  { name: 'ColorInput', component: ColorInput, target: 'input[type=text]', invalid: 'aria-invalid' },
];

/** The control's element: the mounted root itself for a single-element control, else the match inside it. */
function standaloneTarget(wrapper: VueWrapper, entry: Case): Element {
  const root = wrapper.element as Element;
  return root.matches(entry.target) ? root : root.querySelector(entry.target)!;
}

describe('Standalone state="invalid" (no Field)', () => {
  it('covers 13 controls', () => {
    expect(stateControls).toHaveLength(13);
  });

  it.each(stateControls)('$name sets aria-invalid', (entry) => {
    const wrapper = mount(entry.component, { props: { ...entry.props, state: 'invalid' }, attachTo: document.body });
    wrappers.push(wrapper);

    expect(standaloneTarget(wrapper, entry).getAttribute('aria-invalid')).toBe('true');
  });

  it.each(stateControls)('$name is not invalid without the state', (entry) => {
    const wrapper = mount(entry.component, { props: entry.props, attachTo: document.body });
    wrappers.push(wrapper);

    expect(standaloneTarget(wrapper, entry).getAttribute('aria-invalid')).toBeNull();
  });
});

/** Catalogue entries that take no field wiring by design. */
const NoFieldWiring: Readonly<Record<string, string>> = {
  FilterSummary: 'a result count line, not a control',
  Field: 'is the field',
  FormField: 'is the field',
  LabeledField: 'is the field chrome',
  TypedConfirmField: 'draws its own Field (label, helper, error)',
  RowsField: 'draws its own label chrome around a table of controls',
  ControlGroupField: 'draws its own group label chrome',
  OptionTileGroupField: 'draws its own group label chrome',
  OptionTilePicker: 'one tile of a grid; it carries no id so a grid repeats none (hosted-claim test above)',
  ToggleGroupItem: 'an item takes its wiring from its ToggleGroup, never from the field',
  ReactionPicker: 'a toolbar of one-shot actions with no value',
  WizardForm: 'a multi-step flow, not a field control',
  WizardFormSteps: 'a part of WizardForm',
  WizardFormStep: 'a part of WizardForm',
  WizardFormFooter: 'a part of WizardForm',
  SortableGroup: 'a reorder container, not a field control',
  SortableGroupItem: 'a part of SortableGroup',
  SortableGroupMoveButton: 'a part of SortableGroup',
  SortableGroupHandle: 'a part of SortableGroup',
  SelectPickerContent: 'a part; the trigger carries the field (SelectPicker case above)',
  SelectPickerItem: 'a part; the trigger carries the field (SelectPicker case above)',
  MultiSelectPickerTags: 'a part; the trigger carries the field (MultiSelectPicker case above)',
  MultiSelectPickerContent: 'a part; the trigger carries the field (MultiSelectPicker case above)',
  MultiSelectPickerItem: 'a part; the trigger carries the field (MultiSelectPicker case above)',
  ComboboxPickerContent: 'a part; the input carries the field (ComboboxPicker case above)',
  ComboboxPickerItem: 'a part; the input carries the field (ComboboxPicker case above)',
  ComboboxPickerGroup: 'a part; the input carries the field (ComboboxPicker case above)',
  ComboboxPickerSeparator: 'a part; the input carries the field (ComboboxPicker case above)',
  ComboboxPickerEmpty: 'a part; the input carries the field (ComboboxPicker case above)',
};

/** Entries whose description sits on the role=group root while the label points at the first unit. */
const DescribedOnGroup: ReadonlySet<string> = new Set(['DurationInput']);

const handNames = new Set(cases.map((entry) => entry.name));
const catalogue: ReadonlyArray<SmokeCase> = formsCases.filter(
  (entry) => !handNames.has(entry.name) && !(entry.name in NoFieldWiring),
);

async function mountCatalogueEntry(
  entry: SmokeCase,
  fieldProps: Record<string, unknown>,
): Promise<{ wrapper: VueWrapper; carrier: Element | null }> {
  const wrapper = mount(
    {
      render: () =>
        h(Field, { label: 'Name', ...fieldProps }, () => {
          const node = h(entry.component, entry.props);
          return entry.wrap === undefined ? node : entry.wrap(node);
        }),
    },
    { attachTo: document.body },
  );
  wrappers.push(wrapper);
  await nextTick();
  await nextTick();

  const label = wrapper.element.querySelector('label');
  const id = label?.getAttribute('for');
  const byId = id ? Array.from(document.querySelectorAll(`[id="${id}"]`)).find((el) => el !== label) : undefined;
  const byLabel = label?.id ? document.querySelector(`[aria-labelledby~="${label.id}"]`) : null;
  return { wrapper, carrier: byId ?? byLabel };
}

function describedElement(entry: SmokeCase, carrier: Element): Element {
  return (DescribedOnGroup.has(entry.name) ? carrier.closest('[role=group]') : carrier) ?? carrier;
}

describe('Field wiring — every field control of the FormsCases catalogue', () => {
  it('lists each catalogue entry once: tested or exempt by design', () => {
    const names = formsCases.map((entry) => entry.name);
    const known = [...handNames, ...Object.keys(NoFieldWiring)];
    for (const name of known) expect(names, `${name} is not in the FormsCases catalogue`).toContain(name);
    expect(new Set(names).size, 'a catalogue name repeats').toBe(names.length);
    expect(catalogue.length + known.length).toBeGreaterThanOrEqual(names.length);
  });

  describe.each(catalogue)('$name', (entry) => {
    it('is named by the label and described by the helper, and is not invalid', async () => {
      const { wrapper, carrier } = await mountCatalogueEntry(entry, { helper: 'Used on receipts' });

      expect(
        carrier,
        `${entry.name}: neither the label's id nor its aria-labelledby reaches an element`,
      ).not.toBeNull();
      expectNamedByLabel(entry.name, wrapper.element.querySelector('label'), carrier!);
      expect(describedText(wrapper, describedElement(entry, carrier!))).toContain('Used on receipts');
      expect(carrier!.getAttribute('aria-invalid')).toBeNull();
      expect(carrier!.hasAttribute('data-invalid')).toBe(false);
    });

    it('is described by the error and marked invalid', async () => {
      const { wrapper, carrier } = await mountCatalogueEntry(entry, {
        helper: 'Used on receipts',
        error: 'Enter a name',
      });

      expect(carrier).not.toBeNull();
      expect(describedText(wrapper, describedElement(entry, carrier!))).toContain('Enter a name');
      const marked = carrier!.getAttribute('aria-invalid') === 'true' || carrier!.hasAttribute('data-invalid');
      expect(marked, `${entry.name}: the field error is not marked invalid`).toBe(true);
    });
  });
});
