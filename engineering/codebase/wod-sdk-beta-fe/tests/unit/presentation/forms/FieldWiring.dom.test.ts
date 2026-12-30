import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { h, nextTick, toHandlerKey, type Component, type VNode } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import {
  DateInput,
  DatePicker,
  DateRangePicker,
  DateTimeInput,
  EmojiPicker,
  EmojiPickerPopover,
  Field,
  MultiSelectPicker,
  MultiSelectPickerContent,
  MultiSelectPickerItem,
  MultiSelectPickerTrigger,
  OptionTileGroupField,
  OptionTilePicker,
  SelectPicker,
  SelectPickerContent,
  SelectPickerItem,
  SelectPickerTrigger,
  SwitchInput,
  TransferPicker,
  TextInput,
} from '@src/presentation/forms';
import * as forms from '@src/presentation/forms';
import { FieldsetLayout } from '@src/presentation/layout/fieldsetLayout';
import { memoryBroker } from '@src/foundation/storage';
import { submittedEntries, tryEveryPath } from './ControlGestures';
import { fieldControlCases, type FieldControlCase } from './FieldControlCases';
import { formsCases } from './FormsCases';
import { settle } from '../../../support/Async';

const wrappers: Array<VueWrapper> = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
});

/** Draws a control of the matrix with extra props over its own. */
function drawControl(entry: FieldControlCase, extra: Record<string, unknown> = {}): VNode {
  return h(entry.component, { ...entry.props, ...extra }, entry.children ? { default: entry.children } : undefined);
}

async function mountInField(
  entry: FieldControlCase,
  fieldProps: Record<string, unknown>,
  own: Record<string, unknown> = {},
): Promise<VueWrapper> {
  const wrapper = mount(
    { render: () => h(Field, { label: 'Name', ...fieldProps }, () => drawControl(entry, own)) },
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

/** Returns the elements whose description holds a text. */
function describedWith(message: string): ReadonlyArray<Element> {
  return [...document.querySelectorAll('[aria-describedby]')].filter((element) =>
    element
      .getAttribute('aria-describedby')!
      .split(/\s+/)
      .some((id) => document.querySelector(`[id="${id}"]`)?.textContent?.includes(message)),
  );
}

/**
 * Returns the elements the field's label names: by `aria-labelledby`, or by `for` where no name of its own wins. An
 * element out of the accessibility tree is named for nobody.
 */
function namedByLabel(label: HTMLLabelElement): ReadonlyArray<Element> {
  const byFor = `[id="${label.htmlFor}"]:not([aria-label], [aria-labelledby], [aria-hidden=true])`;
  return [...document.querySelectorAll(`${byFor}, [aria-labelledby~="${label.id}"]`)];
}

/** Defines the ways an editor still breaks the contract. */
const Gap = { NamedTwice: 'named twice', DescribedTwice: 'described twice' } as const;
type Gap = (typeof Gap)[keyof typeof Gap];

/** Lists the editors with a gap: each check still runs, and goes red once the gap is closed and its row can go. */
const PendingEditors: Readonly<Record<string, ReadonlyArray<Gap>>> = {};

/** Runs a check that must hold for every control but the pending ones, where it must still fail. */
function expectUnlessPending(entry: FieldControlCase, gap: Gap, check: () => void): void {
  if (PendingEditors[entry.name]?.includes(gap)) {
    expect(check, `${entry.name} is no longer ${gap}: take it off PendingEditors`).toThrow();
  } else {
    check();
  }
}

describe.each(fieldControlCases)('Field wiring — $name', (entry) => {
  const find = (wrapper: VueWrapper): Element => {
    const target = wrapper.element.querySelector(entry.target);
    expect(target, `${entry.name} rendered no \`${entry.target}\``).not.toBeNull();
    return target!;
  };
  /** Returns the control's element, or the group around it that a selector names. */
  const partOf = (target: Element, around: string | undefined): Element =>
    around === undefined ? target : target.closest(around)!;

  it('names the control from the label, once', async () => {
    const wrapper = await mountInField(entry, { helper: 'Used on receipts' });
    const target = find(wrapper);
    const label = wrapper.element.querySelector('label')!;

    expectNamedByLabel(entry.name, label, target);
    expectUnlessPending(entry, Gap.NamedTwice, () => {
      expect(namedByLabel(label)).toEqual([partOf(target, entry.named)]);
    });
    expect(document.querySelectorAll(`[id="${label.htmlFor}"]`), `${entry.name}: the field id repeats`).toHaveLength(1);
  });

  it('describes the control with the helper text, once, and is not invalid', async () => {
    const wrapper = await mountInField(entry, { helper: 'Used on receipts' });
    const target = find(wrapper);

    const described = partOf(target, entry.described);
    expect(describedText(wrapper, described), `${entry.name}: helper text is not announced`).toContain(
      'Used on receipts',
    );
    expectUnlessPending(entry, Gap.DescribedTwice, () => {
      expect(describedWith('Used on receipts')).toEqual([described]);
    });
    expect(target.getAttribute('aria-invalid')).toBeNull();
    expect(target.hasAttribute('data-invalid')).toBe(false);
  });

  it('marks the control invalid and describes it with the error text, once', async () => {
    const wrapper = await mountInField(entry, { helper: 'Used on receipts', error: 'Enter a name' });
    const target = find(wrapper);

    const described = partOf(target, entry.described);
    expect(describedText(wrapper, described).split('Enter a name'), `${entry.name}: error text`).toHaveLength(2);
    expectUnlessPending(entry, Gap.DescribedTwice, () => {
      expect(describedWith('Enter a name')).toEqual([described]);
    });
    if (entry.invalid === 'aria-invalid') expect(target.getAttribute('aria-invalid')).toBe('true');
    if (entry.invalid === 'data-invalid') expect(target.hasAttribute('data-invalid')).toBe(true);
  });
});

describe.each(fieldControlCases.filter((entry) => entry.required !== undefined))('Required — $name', (entry) => {
  it.each([
    ['its own prop', { isRequired: true }, {}],
    ['its Field', {}, { isRequired: true }],
  ])('is required by %s', async (_source, own, fieldProps) => {
    const wrapper = await mountInField(entry, fieldProps, own);
    const parts = entry.requiredParts
      ? [...wrapper.element.querySelectorAll(entry.requiredParts)]
      : [wrapper.element.querySelector(entry.target)!];

    expect(parts.length, `${entry.name} rendered no part to require`).toBeGreaterThan(0);
    for (const part of parts) {
      if (entry.required === 'required') expect(part.hasAttribute('required')).toBe(true);
      if (entry.required === 'aria-required') expect(part.getAttribute('aria-required')).toBe('true');
      if (entry.required === 'description') expect(describedText(wrapper, part)).toContain('Required');
    }
  });
});

/** Defines what surrounds a control, and the props of its own. */
interface Surroundings {
  readonly own?: Record<string, unknown>;
  readonly wrap?: (control: () => VNode) => VNode;
}

/** The ways a control gets locked; the group is a real `<fieldset>`, natively disabled too. */
const lockSources: ReadonlyArray<readonly [name: string, (lock: Record<string, boolean>) => Surroundings]> = [
  ['its own prop', (lock) => ({ own: lock })],
  ['its Field', (lock) => ({ wrap: (control) => h(Field, { label: 'Name', ...lock }, control) })],
  ['its group', (lock) => ({ wrap: (control) => h(OptionTileGroupField, { label: 'Name', ...lock }, control) })],
];

/** The ways a control gets disabled: a layout fieldset locks too, and has no read-only. */
const disableSources: typeof lockSources = [
  ...lockSources,
  ['a layout fieldset', (lock) => ({ wrap: (control) => h(FieldsetLayout, lock, control) })],
];

/** The name each control of the matrix submits under; a control of several parts adds its own endings. */
const SubmitName = 'field';

/** Defines a control inside a form, and what it did there. */
interface FormMount {
  readonly form: HTMLFormElement;
  /** Every event the control fired, beside those of a view the reader may still change. */
  readonly events: ReadonlyArray<string>;
}

/** Mounts a control with the value it holds into a form, and records each event it declares. */
async function mountInForm(entry: FieldControlCase, { own, wrap = (control) => control() }: Surroundings = {}) {
  const events: Array<string> = [];
  const { emits = [] } = entry.component as { emits?: ReadonlyArray<string> | Record<string, unknown> };
  const names = new Set(['update:modelValue', ...(Array.isArray(emits) ? emits : Object.keys(emits))]);
  for (const view of entry.views ?? []) names.delete(view);
  const listeners = Object.fromEntries([...names].map((name) => [toHandlerKey(name), () => events.push(name)]));
  const props = { name: SubmitName, 'aria-label': 'Name', ...entry.held, ...own, ...listeners };

  const wrapper = mount(
    { render: () => h('form', [wrap(() => drawControl(entry, props))]) },
    { attachTo: document.body },
  );
  wrappers.push(wrapper);
  await settle();
  for (const image of document.querySelectorAll('img')) {
    Object.defineProperties(image, { naturalWidth: { value: 100 }, naturalHeight: { value: 100 } });
    image.dispatchEvent(new Event('load'));
  }
  await settle();
  events.length = 0;
  return { form: wrapper.element as HTMLFormElement, events } satisfies FormMount;
}

describe.each(fieldControlCases)('Lock matrix — $name', (entry) => {
  const typed = entry.typed ?? 'a7';
  const sends = typeof entry.sends === 'string' ? undefined : entry.sends;
  const sentTexts = (form: HTMLFormElement): ReadonlyArray<string> =>
    submittedEntries(form)
      .filter(([name]) => name.startsWith(SubmitName))
      .map(([, value]) => value);

  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 100));
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('submits its value under its name, and nothing else', async () => {
    const { form } = await mountInForm(entry);

    expect(sentTexts(form)).toEqual(sends ?? []);
    expect(submittedEntries(form).filter(([name]) => !name.startsWith(SubmitName))).toEqual([]);
  });

  it('changes while it is open, and a reset restores what it submits', async () => {
    const { form, events } = await mountInForm(entry);
    await tryEveryPath(typed);
    expect(events.length, `${entry.name}: no path changed it, so the locked runs prove nothing`).toBeGreaterThan(0);

    form.reset();
    await settle();
    if (sends) expect(sentTexts(form)).toEqual(sends);
  });

  it.each(disableSources)('keeps its value and submits nothing, disabled by %s', async (_source, lockedBy) => {
    const { form, events } = await mountInForm(entry, lockedBy({ isDisabled: true }));
    await tryEveryPath(typed);

    expect(events).toEqual([]);
    expect(submittedEntries(form)).toEqual([]);
    expect(document.querySelector('[aria-expanded=true]'), `${entry.name}: a panel opened`).toBeNull();
  });

  it.each(lockSources)('keeps and submits its value, read-only by %s', async (_source, lockedBy) => {
    const { form, events } = await mountInForm(entry, lockedBy({ isReadOnly: true }));
    await tryEveryPath(typed);

    expect(events).toEqual([]);
    expect(sentTexts(form)).toEqual(sends ?? []);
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
  /** Whether that control still takes the field's name: a popup list has no other, and a nameless one is invalid. */
  readonly isNamed?: boolean;
}

const listItem = (): Array<VNode> => [
  h(SelectPickerTrigger),
  h(SelectPickerContent, null, () => h(SelectPickerItem, { value: 'a', label: 'Alpha' })),
];

const hosts: ReadonlyArray<HostCase> = [
  {
    name: 'SelectPicker',
    render: () => h(SelectPicker, { defaultOpen: true }, { default: listItem }),
    embedded: '[role=listbox]',
    carriers: 1,
    unwired: '[role=listbox]',
    isNamed: true,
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
    isNamed: true,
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
        [1, 2, 3].map((n) => h(OptionTilePicker, { label: `Option ${n}`, isSelected: false })),
      ),
    embedded: 'button[aria-pressed]',
    carriers: 0,
  },
  {
    name: 'EmojiPicker',
    render: () => h(EmojiPicker, { storage: memoryBroker() }),
    embedded: 'button[aria-pressed]',
    carriers: 1,
    unwired: 'input[type=search]',
  },
];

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
    expect(inner!.getAttribute('aria-labelledby'), `${host.name}: the name of the embedded control`).toBe(
      host.isNamed ? wrapper.element.querySelector('label')!.id : null,
    );
    for (const name of ['aria-describedby', 'aria-invalid', 'aria-required', 'data-invalid', 'required']) {
      expect(inner!.hasAttribute(name), `${host.name}: the embedded control took the field's ${name}`).toBe(false);
    }
  });

  it('keeps a single wiring when a ListboxPicker is hosted by a picker', async () => {
    const wrapper = mount(
      {
        render: () =>
          h(Field, { label: 'Fruit' }, () => h(TransferPicker, { options: [{ value: 'a', label: 'Alpha' }] })),
      },
      { attachTo: document.body },
    );
    wrappers.push(wrapper);
    await nextTick();

    const id = wrapper.element.querySelector('label')?.getAttribute('for');
    expect(document.querySelectorAll(`[id="${id}"]`), 'the field id is on more than one element').toHaveLength(1);
  });
});

describe('Field wiring — a native input with an id of its own', () => {
  it.each(['CheckboxInput', 'RadioInput', 'SwitchInput', 'TagsInput'] as const)(
    '%s is named by the label, whose `for` points at the id of the field',
    (name) => {
      const wrapper = mount(
        { render: () => h(Field, { label: 'Name' }, () => h(forms[name] as Component, { id: 'own' })) },
        { attachTo: document.body },
      );
      wrappers.push(wrapper);
      const input = wrapper.get('input:not([type=hidden])');
      expect(input.attributes('id')).toBe('own');
      expect(input.attributes('aria-labelledby')).toBe(wrapper.get('label').attributes('id'));
    },
  );
});

describe('Field wiring — a consumer attribute wins', () => {
  it.each([
    ['SwitchInput', SwitchInput],
    ['TextInput', TextInput],
    ['DateInput', DateInput],
  ])('keeps an explicit aria-describedby on %s beside the field description', async (_name, component) => {
    const wrapper = mount(
      {
        render: () =>
          h(Field, { label: 'Notify', helper: 'Weekly' }, () =>
            h(component as Component, { 'aria-describedby': 'extra' }),
          ),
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
        render: () => h(Field, { label: 'Mood', ...fieldProps }, () => h(EmojiPicker, { storage: memoryBroker() })),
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
            h(EmojiPickerPopover, { storage: memoryBroker(), defaultOpen: true, ...popoverProps }),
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
    const entry = fieldControlCases.find((candidate) => candidate.name === 'ImageEditor')!;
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
  const imageEditor = (): FieldControlCase => fieldControlCases.find((candidate) => candidate.name === 'ImageEditor')!;
  const innerControls = (): Array<HTMLInputElement> =>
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

/** The control's element: the mounted root itself for a single-element control, else the match inside it. */
function standaloneTarget(wrapper: VueWrapper, entry: FieldControlCase): Element {
  const root = wrapper.element as Element;
  return root.matches(entry.target) ? root : root.querySelector(entry.target)!;
}

/** The controls with an `isInvalid` of their own; the others take the state from a field alone. */
const invalidCases = fieldControlCases.filter(
  (entry) => 'isInvalid' in (entry.component as { props: Record<string, unknown> }).props,
);

it('finds the controls with an isInvalid of their own', () => {
  expect(invalidCases.length).toBeGreaterThan(30);
});

describe.each(invalidCases)('Invalid without a Field — $name', (entry) => {
  const isMarked = (props: Record<string, unknown>): boolean => {
    const wrapper = mount({ render: () => drawControl(entry, props) }, { attachTo: document.body });
    wrappers.push(wrapper);
    const target = standaloneTarget(wrapper, entry);
    return target.getAttribute('aria-invalid') === 'true' || target.hasAttribute('data-invalid');
  };

  it('is marked by its own isInvalid', () => {
    expect(isMarked({ isInvalid: true })).toBe(true);
    expect(isMarked({})).toBe(false);
  });
});

/** Catalogue entries that take no field wiring by design. */
const NoFieldWiring: Readonly<Record<string, string>> = {
  FilterSummary: 'a result count line, not a control',
  Field: 'is the field',
  LabeledField: 'is the field chrome',
  TypedConfirmField: 'draws its own Field (label, helper, error)',
  RowsField: 'draws its own label chrome around a table of controls',
  ControlGroupField: 'draws its own group label chrome',
  OptionTileGroupField: 'draws its own group label chrome; it locks the controls inside it (lock matrix above)',
  OptionTilePicker: 'one tile of a grid; it carries no id so a grid repeats none (hosted-claim test above)',
  ToggleGroupItem: 'an item takes its wiring from its ToggleGroup, never from the field',
  ListboxPickerItem: 'a part of ListboxPicker (case above)',
  ListboxPickerGroup: 'a part of ListboxPicker',
  ListboxPickerSeparator: 'a part of ListboxPicker',
  ListboxPickerEmpty: 'a part of ListboxPicker',
  EditableInputPreview: 'a part of EditableInput (case above)',
  EditableInputInput: 'a part of EditableInput (case above)',
  EditableInputSubmit: 'a part of EditableInput',
  EditableInputCancel: 'a part of EditableInput',
  WizardForm: 'a multi-step flow, not a field control',
  WizardFormSteps: 'a part of WizardForm',
  WizardFormStep: 'a part of WizardForm',
  WizardFormFooter: 'a part of WizardForm',
  SortableGroup: 'a reorder container, not a field control',
  SortableGroupItem: 'a part of SortableGroup',
  SortableGroupMoveButton: 'a part of SortableGroup',
  SortableGroupHandle: 'a part of SortableGroup',
  SelectPickerTrigger: 'a part; it carries the field for its picker (ChoicePicker case above)',
  SelectPickerValue: 'a part of the trigger',
  SelectPickerContent: 'a part; the trigger carries the field (SelectPicker case above)',
  SelectPickerItem: 'a part; the trigger carries the field (SelectPicker case above)',
  MultiSelectPickerTrigger: 'a part; it carries the field for its picker (MultiSelectPicker case above)',
  MultiSelectPickerTags: 'a part; the trigger carries the field (MultiSelectPicker case above)',
  MultiSelectPickerContent: 'a part; the trigger carries the field (MultiSelectPicker case above)',
  MultiSelectPickerItem: 'a part; the trigger carries the field (MultiSelectPicker case above)',
  ComboboxPickerInput: 'a part; it carries the field for its picker (ComboboxPicker case above)',
  ComboboxPickerContent: 'a part; the input carries the field (ComboboxPicker case above)',
  ComboboxPickerItem: 'a part; the input carries the field (ComboboxPicker case above)',
};

describe('Field wiring — every control is in the matrix', () => {
  const covered = new Set<string>(fieldControlCases.map((entry) => entry.name));

  it('lists each catalogue entry once: tested or exempt by design', () => {
    const names = formsCases.map((entry) => entry.name);
    const known = [...covered, ...Object.keys(NoFieldWiring)];
    expect(new Set(names).size, 'a catalogue name repeats').toBe(names.length);
    expect(
      names.filter((name) => !known.includes(name)),
      'neither tested nor exempt',
    ).toEqual([]);
    expect(
      known.filter((name) => !names.includes(name)),
      'not in the FormsCases catalogue',
    ).toEqual([]);
  });

  it('tests every exported component that takes a lock', () => {
    const lockable = Object.entries(forms).flatMap(([name, value]) => {
      const { props } = value as { props?: Record<string, unknown> };
      return props && ('isReadOnly' in props || 'isDisabled' in props) ? [name] : [];
    });

    expect(lockable.length).toBeGreaterThan(50);
    expect(lockable.filter((name) => !covered.has(name) && !(name in NoFieldWiring))).toEqual([]);
  });
});
