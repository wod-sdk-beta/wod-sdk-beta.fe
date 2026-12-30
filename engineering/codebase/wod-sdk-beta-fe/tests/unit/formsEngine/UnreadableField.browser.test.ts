import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type Component } from 'vue';
import { Temporal } from 'temporal-polyfill';
import { ExactNumber } from '@src/foundation/numbers';
import { ResultExtensions } from '@src/foundation/results';
import type { StandardSchemaV1 } from '@src/foundation/validators';
import type { AppForm, AppFormOptions, FormEngine } from '@src/formsEngine';
import { houseFormEngine } from '@src/formsEngine/adapters/house';
import { tanstackFormEngine } from '@src/formsEngine/adapters/tanstack';
import { DateInput, DateTimeInput, ExactNumberInput, Field, NumberInput, TimeInput } from '@src/presentation/forms';
import { settle } from '../../support/Async';
import { canTypeDates } from '../../support/NativeKeys';
import '@src/index.css';

/* A control of an engine's form that shows text it cannot read, under real keys and a real submit. */

interface Values {
  readonly held: unknown;
}

let wrapper: VueWrapper | undefined;
/* Left first: Firefox keeps its message over the page, and takes the clicks there, when a field goes with the focus. */
afterEach(() => {
  (document.activeElement as HTMLElement | null)?.blur();
  wrapper?.unmount();
});

const formElement = (): HTMLFormElement => wrapper!.element as HTMLFormElement;
const field = (): HTMLInputElement => formElement().querySelector('input:not([type=hidden])')!;
const isMarked = (): boolean => field().getAttribute('aria-invalid') === 'true';
/** The texts under the field, its label aside. */
const shown = (): string => [...formElement().querySelectorAll('p')].map((node) => node.textContent?.trim()).join('|');

/** `settle`, and the macrotask TanStack validates in. */
async function settled(): Promise<void> {
  await settle();
  await new Promise((resolve) => setTimeout(resolve, 20));
  await settle();
}

async function press(...keys: ReadonlyArray<string>): Promise<void> {
  for (const key of keys) {
    await userEvent.keyboard(key);
    await settled();
  }
}

async function save(): Promise<void> {
  await userEvent.click(formElement().querySelector(':scope > button')!);
  await settled();
}

const requires: StandardSchemaV1<Values, Values> = {
  '~standard': {
    version: 1,
    vendor: 'test',
    validate: (value) =>
      (value as Values).held === null
        ? { issues: [{ path: ['held'], message: 'Required' }] }
        : { value: value as Values },
  },
};

interface Mounted {
  readonly form: AppForm<Values>;
  readonly saved: Array<unknown>;
}

async function open(
  engine: FormEngine,
  control: Component,
  value: unknown,
  {
    isNative = false,
    isStrict = false,
    ...options
  }: Partial<AppFormOptions<Values>> & {
    readonly isNative?: boolean;
    readonly isStrict?: boolean;
  } = {},
): Promise<Mounted> {
  const saved: Array<unknown> = [];
  let form!: AppForm<Values>;
  wrapper = mount(
    {
      setup: () => {
        form = engine.useAppForm<Values>({
          defaultValues: { held: value },
          schema: requires,
          onSubmit: async ({ held }) => {
            saved.push(held === null ? null : String(held));
            return ResultExtensions.ok(undefined);
          },
          ...options,
        });
        const held = form.field('held');
        return () =>
          h('form', { novalidate: !isStrict || undefined, onSubmit: (event: Event) => void form.handleSubmit(event) }, [
            /* First, so that an error under the field does not move it from under a click. */
            h('button', 'Save'),
            h(Field as Component, { field: held, label: 'Held' }, () =>
              h(control, {
                ...(isNative && { isNative }),
                modelValue: held.value,
                'onUpdate:modelValue': (next: unknown) => (held.value = next),
                onBlur: held.onBlur,
              }),
            ),
          ]);
      },
    },
    { attachTo: document.body },
  );
  await settled();
  field().focus();
  return { form, saved };
}

const exact = (token: string): ExactNumber => (ExactNumber.parse(token) as { value: ExactNumber }).value;

describe.each<[string, FormEngine]>([
  ['house', houseFormEngine],
  ['tanstack', tanstackFormEngine],
])('a %s form', (_engine, engine) => {
  it.for<[string, Component, unknown, ReadonlyArray<string>, string, boolean, unknown?]>([
    ['native DateInput', DateInput, Temporal.PlainDate.from('2026-02-15'), ['{Backspace}'], 'Enter a valid date', true],
    ['DateInput', DateInput, Temporal.PlainDate.from('2026-02-15'), ['2026-02-31'], 'Enter a valid date', false],
    ['TimeInput', TimeInput, Temporal.PlainTime.from('09:30'), ['25:00'], 'Enter a valid time', false],
    [
      'DateTimeInput',
      DateTimeInput,
      Temporal.PlainDateTime.from('2026-02-15T09:30'),
      ['2026-02-31 10:00'],
      'Enter a valid date and time',
      false,
    ],
    ['NumberInput', NumberInput, 12, ['5', 'e'], 'Enter a valid number', false, 5],
    [
      'ExactNumberInput',
      ExactNumberInput,
      exact('12.5'),
      ['1.'],
      'Enter a complete decimal number using a dot as the decimal separator.',
      false,
    ],
  ])(
    'does not save over an unreadable %s, says why and goes to it',
    async ([, control, value, keys, words, isNative, held = value], { skip }) => {
      skip(isNative && !canTypeDates, 'no key spoils a native date here');
      const { form, saved } = await open(engine, control, value, { isNative });
      if (!isNative) field().select();
      await press(...keys);
      expect([shown(), form.state.isValid]).toEqual(['', true]);
      await save();
      expect([saved, shown(), isMarked()]).toEqual([[], words, true]);
      expect(String(form.values.held)).toBe(String(held));
      expect(form.state.isValid).toBe(false);
      expect(form.field('held').errors).toEqual([words]);
      expect(document.activeElement, 'the field did not get the focus').toBe(field());

      if (isNative) await press('{ArrowUp}');
      else {
        field().select();
        await press('{Backspace}');
      }
      expect(shown()).not.toContain(words);
    },
  );

  it.skipIf(!canTypeDates)('shows its own words, never "Required", over a field that held nothing', async () => {
    const { saved } = await open(engine, DateInput, null, { isNative: true, validateOn: 'blur' });
    await press('1');
    field().blur();
    await settled();
    expect(shown()).toBe('Enter a valid date');
    await save();
    expect([saved, shown()]).toEqual([[], 'Enter a valid date']);
    field().focus();
    await press('{Backspace}');
    expect([field().validity.badInput, shown()]).toEqual([false, 'Required']);
  });

  it.each([
    ['12.5', 12.5],
    ['-5', -5],
    ['5e2', 500],
  ])('flashes no error while %s is typed', async (text, value) => {
    const { form } = await open(engine, NumberInput, 7, { validateOn: 'change' });
    const errors = new Set<string>();
    const watcher = new MutationObserver(() => errors.add(`${shown()}${isMarked()}`));
    watcher.observe(formElement(), { subtree: true, childList: true, attributes: true, characterData: true });
    field().select();
    await press(...text);
    field().blur();
    await settled();
    watcher.disconnect();
    expect([form.values.held, [...errors].filter((seen) => seen !== 'false')]).toEqual([value, []]);
  });

  it('saves nothing on blur beside an unreadable text, and what the field holds once it reads', async () => {
    const { saved, form } = await open(engine, NumberInput, 12, { submitOn: 'blur' });
    field().select();
    await press('5', 'e');
    field().blur();
    await settled();
    expect([saved, form.values.held]).toEqual([[], 5]);
    field().focus();
    await press('{End}', '1');
    field().blur();
    await settled();
    expect(saved).toEqual(['50']);
  });

  it.each([
    ['a reset', (form: AppForm<Values>) => form.reset()],
    ['a value set to the one held', (form: AppForm<Values>) => form.setValue('held', null)],
  ])('drops the text on %s', async (_name, drop) => {
    const { form } = await open(engine, NumberInput, null, { validateOn: 'change' });
    await press('-');
    field().blur();
    await settled();
    expect([shown(), field().validity.badInput]).toEqual(['Enter a valid number', true]);
    drop(form);
    await settled();
    expect([field().validity.badInput, isMarked() && shown() !== 'Required']).toEqual([false, false]);
    expect(shown()).not.toContain('Enter a valid number');
  });

  it('shows the default at once on a reset, the focus still in the field', async () => {
    const { form } = await open(engine, NumberInput, 12);
    field().select();
    await press('5', '5');
    form.reset();
    await settled();
    expect([field().value, document.activeElement === field()]).toEqual(['12', true]);
    field().select();
    await press('7');
    expect(form.values.held).toBe(7);
  });

  it('keeps an unreadable text beside a good value typed into the other control of its field', async () => {
    const saved: Array<unknown> = [];
    interface Ranged {
      readonly range: Readonly<Record<string, number | null>>;
    }
    let form!: AppForm<Ranged>;
    wrapper = mount(
      {
        setup: () => {
          form = engine.useAppForm<Ranged>({
            defaultValues: { range: { from: 1, to: 2 } },
            onSubmit: async ({ range }) => {
              saved.push({ ...range });
              return ResultExtensions.ok(undefined);
            },
          });
          const range = form.field('range');
          const box = (part: string) =>
            h(NumberInput, {
              modelValue: range.value[part],
              'onUpdate:modelValue': (next: number | null) => (range.value = { ...range.value, [part]: next }),
              onBlur: range.onBlur,
            });
          return () =>
            h('form', { novalidate: true, onSubmit: (event: Event) => void form.handleSubmit(event) }, [
              h('button', 'Save'),
              h(Field as Component, { field: range, label: 'Range' }, () => [box('from'), box('to')]),
            ]);
        },
      },
      { attachTo: document.body },
    );
    await settled();
    const [from, to] = [...formElement().querySelectorAll('input')] as [HTMLInputElement, HTMLInputElement];
    const type = async (input: HTMLInputElement, ...keys: ReadonlyArray<string>): Promise<void> => {
      input.focus();
      input.select();
      await press(...keys);
      input.blur();
      await settled();
    };
    await type(from, '5', 'e');
    await type(to, '9');
    expect([from.validity.badInput, from.getAttribute('aria-invalid')]).toEqual([true, 'true']);
    await save();
    expect([saved, shown(), document.activeElement === from]).toEqual([[], 'Enter a valid number', true]);

    form.setValue('range', { ...form.values.range });
    await settled();
    expect([from.value, shown()], 'a write that changes nothing left the text').toEqual(['5', '']);
    await save();
    expect(saved).toEqual([{ from: 5, to: 9 }]);
  });

  it('leaves the check to the browser in a form that has it', async () => {
    const { saved } = await open(engine, NumberInput, 12, { isStrict: true });
    field().select();
    await press('5', 'e', '{Enter}');
    expect([saved, isMarked(), shown()]).toEqual([[], true, 'Enter a valid number']);
  });
});
