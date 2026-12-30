import { flushPromises, mount } from '@vue/test-utils';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { defineComponent } from 'vue';

import { ResultExtensions } from '@src/foundation/results';
import type { StandardSchemaV1 } from '@src/foundation/validators';
import { ValidateOn, type AppForm, type AppFormOptions, type FormEngine } from '@src/formsEngine';
import { houseFormEngine } from '@src/formsEngine/adapters/house';
import { tanstackFormEngine } from '@src/formsEngine/adapters/tanstack';

/* A schema that asks a server: it answers late, out of order or not at all, and the form must not keep a trace. */

interface Account {
  readonly name: string;
  readonly plan: string;
}

type Answer = StandardSchemaV1.Result<Account>;

const taken: Answer = { issues: [{ path: ['name'], message: 'Taken' }] };
const engines: ReadonlyArray<[string, FormEngine]> = [
  ['house', houseFormEngine],
  ['tanstack', tanstackFormEngine],
];

const cleanups: Array<() => void> = [];
afterEach(() => {
  cleanups.splice(0).forEach((cleanup) => cleanup());
  vi.useRealTimers();
});

function schemaOf(validate: (value: Account) => Answer | Promise<Answer>): StandardSchemaV1<Account, Account> {
  return { '~standard': { version: 1, vendor: 'test', validate: (value) => validate(value as Account) } };
}

/** A schema whose every run waits for the test's answer. */
function heldSchema() {
  const runs: Array<(answer: Answer) => void> = [];
  return { runs, schema: schemaOf(() => new Promise<Answer>((resolve) => runs.push(resolve))) };
}

function open(engine: FormEngine, options: Partial<AppFormOptions<Account>>): AppForm<Account> {
  let form!: AppForm<Account>;
  const wrapper = mount(
    defineComponent({
      setup() {
        form = engine.useAppForm<Account>({
          defaultValues: { name: 'ann', plan: 'free' },
          onSubmit: async () => ResultExtensions.ok(undefined),
          ...options,
        });
        return () => null;
      },
    }),
  );
  cleanups.push(() => wrapper.unmount());
  return form;
}

describe.each(engines)('%s async validation', (_name, engine) => {
  it.each<[string, (form: AppForm<Account>) => Promise<boolean>]>([
    ['a submit', (form) => form.handleSubmit()],
    ['a whole-form validate', (form) => form.validate()],
  ])('stops reporting isValidating once %s overtakes a step gate that never answered', async (_what, overtake) => {
    const { runs, schema } = heldSchema();
    const form = open(engine, { schema });
    const gate = form.validate({ fields: ['name'] });
    await flushPromises();
    expect(form.state.isValidating).toBe(true);

    const overtaking = overtake(form);
    await vi.waitFor(() => expect(runs).toHaveLength(2));
    runs[1]!({ value: { name: 'ann', plan: 'free' } });

    expect(await overtaking).toBe(true);
    await flushPromises();
    expect(form.state.isValidating).toBe(false);

    // The gate's own answer arrives last and changes nothing.
    runs[0]!(taken);
    expect(await gate).toBe(false);
    expect(form.state.isValid).toBe(true);
    expect(form.field('name').errors).toEqual([]);
  });

  it('asks a schema that failed to run again on the next blur, though the values are the same', async () => {
    const validate = vi
      .fn<(value: Account) => Promise<Answer>>()
      .mockRejectedValueOnce(new TypeError('offline'))
      .mockImplementation(async (value) => ({ value }));
    const form = open(engine, { schema: schemaOf(validate), validateOn: ValidateOn.Blur });

    form.field('name').onBlur();
    await vi.waitFor(() => expect(form.state.isValid).toBe(false));

    form.field('name').onBlur();
    await vi.waitFor(() => expect(form.state.isValid).toBe(true));
    expect(validate).toHaveBeenCalledTimes(2);
  });

  it('drops an answer about values that were edited since', async () => {
    const { runs, schema } = heldSchema();
    const form = open(engine, { schema, validateOn: ValidateOn.Change });

    form.setValue('name', 'bob');
    await vi.waitFor(() => expect(runs).toHaveLength(1));
    form.setValue('name', 'cat');
    await vi.waitFor(() => expect(runs).toHaveLength(2));
    runs[1]!({ value: { name: 'cat', plan: 'free' } });
    await flushPromises();
    runs[0]!(taken);
    await flushPromises();

    expect(form.field('name').errors).toEqual([]);
    expect(form.state.isValid).toBe(true);
    await vi.waitFor(() => expect(form.state.isValidating).toBe(false));
  });
});
