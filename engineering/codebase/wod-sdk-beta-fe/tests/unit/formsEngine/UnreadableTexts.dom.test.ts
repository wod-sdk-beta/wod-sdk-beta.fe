import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, KeepAlive, nextTick, ref, type Component, type VNode } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import type { FieldBinding } from '@src/foundation/primitives/formControlContext';
import { ResultExtensions } from '@src/foundation/results';
import type { AppForm, AppFormOptions, FormEngine } from '@src/formsEngine';
import { houseFormEngine } from '@src/formsEngine/adapters/house';
import { tanstackFormEngine } from '@src/formsEngine/adapters/tanstack';
import { Field, TextInput, TimeInput } from '@src/presentation/forms';
import { Temporal } from 'temporal-polyfill';

/* What a form does with a field whose control shows text it cannot read. Every case runs under both adapters. */

interface Shift {
  readonly at: Temporal.PlainTime | null;
}

interface Roster {
  readonly name: string;
  readonly shifts: ReadonlyArray<Shift>;
}

const wrappers: Array<VueWrapper> = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  vi.useRealTimers();
});

async function settle(): Promise<void> {
  for (let index = 0; index < 30; index += 1) await Promise.resolve();
  await nextTick();
  await new Promise((resolve) => setTimeout(resolve, 20));
}

const words = 'Enter a valid time';
const at = (time: string): Shift => ({ at: Temporal.PlainTime.from(time) });

interface Mounted {
  readonly form: AppForm<Roster>;
  readonly saved: Array<Roster>;
  readonly isLocked: { value: boolean };
  readonly shown: () => Array<string>;
  readonly errors: () => Array<ReadonlyArray<string>>;

  /** Types into the shift at an index and leaves it. */
  readonly type: (index: number, text: string) => Promise<void>;
}

async function mountRoster(engine: FormEngine, options: Partial<AppFormOptions<Roster>> = {}): Promise<Mounted> {
  let form!: AppForm<Roster>;
  const saved: Array<Roster> = [];
  const isLocked = ref(false);
  const bind = (field: FieldBinding<unknown>) => ({
    modelValue: field.value,
    'onUpdate:modelValue': (next: unknown) => (field.value = next),
    onBlur: field.onBlur,
  });
  const wrapper = mount(
    defineComponent({
      setup() {
        form = engine.useAppForm<Roster>({
          defaultValues: { name: 'Night', shifts: [at('09:00'), at('10:00'), at('11:00')] },
          onSubmit: async (values) => {
            saved.push(values);
            return ResultExtensions.ok(undefined);
          },
          ...options,
        });
        const block = (path: string, key: string, control: Component, props = {}): VNode =>
          h(Field as Component, { key, field: form.field(path) }, () =>
            h(control, { ...props, ...bind(form.field(path) as FieldBinding<unknown>) }),
          );
        return () =>
          h('form', [
            block('name', 'name', TextInput),
            ...form
              .array('shifts')
              .keys.map((key, index) => block(`shifts[${index}].at`, key, TimeInput, { isDisabled: isLocked.value })),
          ]);
      },
    }),
    { attachTo: document.body },
  );
  wrappers.push(wrapper);
  await settle();
  const inputs = () => wrapper.findAll<HTMLInputElement>('input[placeholder="--:--"]');
  return {
    form,
    saved,
    isLocked,
    shown: () => inputs().map((input) => input.element.value),
    errors: () => form.values.shifts.map((_shift, index) => form.field(`shifts[${index}].at`).errors),
    type: async (index, text) => {
      await inputs()[index]!.setValue(text);
      await inputs()[index]!.trigger('blur');
      await settle();
    },
  };
}

describe.each<[string, FormEngine]>([
  ['house', houseFormEngine],
  ['tanstack', tanstackFormEngine],
])('%s: a field that shows text it cannot read', (_name, engine) => {
  it('refuses the submit and the gates that select it, and lets the others through', async () => {
    const { form, saved, type, errors } = await mountRoster(engine);
    await type(1, '25:00');
    expect([errors(), form.state.isValid]).toEqual([[[], [words], []], false]);
    expect(form.useFormState((state) => state.isValid).value).toBe(false);
    expect(await form.handleSubmit()).toBe(false);
    expect([saved, form.state.isSubmitSuccessful, form.state.isSubmitting]).toEqual([[], false, false]);
    expect(await form.validate()).toBe(false);
    expect(await form.validate({ fields: ['shifts[1]'] })).toBe(false);
    expect(await form.validate({ fields: ['name', 'shifts[0]'] })).toBe(true);

    await type(1, '12:00');
    expect([errors(), form.state.isValid]).toEqual([[[], [], []], true]);
    expect(await form.handleSubmit()).toBe(true);
    expect(saved.map(({ shifts }) => shifts.map((shift) => String(shift.at)))).toEqual([
      ['09:00:00', '12:00:00', '11:00:00'],
    ]);
  });

  it('keeps the error with its row, and drops it with the row', async () => {
    const { form, type, errors, shown } = await mountRoster(engine);
    await type(2, '25:00');
    form.array('shifts').remove(0);
    await settle();
    expect([errors(), shown()]).toEqual([
      [[], [words]],
      ['10:00', '25:00'],
    ]);
    form.array('shifts').remove(1);
    await settle();
    expect([errors(), form.state.isValid, await form.handleSubmit()]).toEqual([[[]], true, true]);
  });

  it('shows the held value again on a reset, and on a write to the field or to what holds it', async () => {
    const { form, type, errors, shown } = await mountRoster(engine);
    const drops: ReadonlyArray<() => void> = [
      () => form.reset(),
      () => form.field('shifts[1].at').setValue(form.values.shifts[1]!.at),
      () => form.setValue('shifts', form.values.shifts),
    ];
    for (const drop of drops) {
      await type(1, '25:00');
      expect(shown()[1]).toBe('25:00');
      drop();
      await settle();
      expect([shown(), errors()]).toEqual([
        ['09:00', '10:00', '11:00'],
        [[], [], []],
      ]);
    }
    await type(1, '25:00');
    form.setValue('name', 'Day');
    await settle();
    expect(shown()[1], 'a write to another field dropped the text').toBe('25:00');
  });

  it('never blocks the form from behind a lock', async () => {
    const { form, type, isLocked, shown } = await mountRoster(engine);
    await type(1, '25:00');
    isLocked.value = true;
    await settle();
    expect([shown()[1], form.state.isValid, await form.handleSubmit()]).toEqual(['10:00', true, true]);
  });

  it('saves on change what was held back beside it, once the text is gone', async () => {
    const { form, saved, type } = await mountRoster(engine, { submitOn: 'change' });
    await type(1, '25:00');
    form.setValue('name', 'Day');
    await settle();
    expect(saved).toEqual([]);
    await type(1, '10:00');
    expect(saved.map(({ name }) => name)).toEqual(['Day']);

    await type(1, '25:00');
    await type(1, '10:00');
    expect(saved, 'a visit saved again').toHaveLength(1);
  });

  /** Mounts one time field over a path a test changes, inside a page a test leaves. */
  async function mountEditor() {
    const saved: Array<Roster> = [];
    const [index, isOpen] = [ref(0), ref(true)];
    let form!: AppForm<Roster>;
    const Page = defineComponent({
      setup: () => () => {
        const field = form.field(`shifts[${index.value}].at`);
        return h(Field as Component, { field }, () =>
          h(TimeInput, {
            modelValue: field.value as Temporal.PlainTime | null,
            'onUpdate:modelValue': (next: Temporal.PlainTime | null) => (field.value = next),
          }),
        );
      },
    });
    const wrapper = mount(
      defineComponent({
        setup() {
          form = engine.useAppForm<Roster>({
            defaultValues: { name: 'Night', shifts: [{ at: null }, { at: null }, at('11:00')] },
            onSubmit: async (values) => {
              saved.push(values);
              return ResultExtensions.ok(undefined);
            },
          });
          return () => h('form', [h(KeepAlive, () => (isOpen.value ? h(Page) : null))]);
        },
      }),
      { attachTo: document.body },
    );
    wrappers.push(wrapper);
    await settle();
    const input = () => wrapper.find<HTMLInputElement>('input[placeholder="--:--"]');
    await input().setValue('25:00');
    await input().trigger('blur');
    await settle();
    const state = () => [input().element.value, input().attributes('aria-invalid'), wrapper.text()];
    expect(state()).toEqual(['25:00', 'true', words]);
    return { form, saved, index, isOpen, state };
  }

  it.each([
    ['one that holds nothing either', 1, ''],
    ['a filled one', 2, '11:00'],
  ])('drops the text as its field is bound to another value: %s', async (_name, next, shown) => {
    const { form, index, state } = await mountEditor();
    index.value = next;
    await settle();
    expect([state(), form.state.isValid]).toEqual([[shown, undefined, ''], true]);
    index.value = 0;
    await settle();
    expect(state(), 'the text came back').toEqual(['', undefined, '']);
  });

  it('holds nothing back from a page kept aside, and does again once it is back', async () => {
    const { form, saved, isOpen, state } = await mountEditor();
    isOpen.value = false;
    await settle();
    expect([form.state.isValid, await form.handleSubmit(), saved.length]).toEqual([true, true, 1]);
    isOpen.value = true;
    await settle();
    expect([state(), form.state.isValid]).toEqual([['25:00', 'true', words], false]);
    expect(await form.handleSubmit()).toBe(false);
  });
});
