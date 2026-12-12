import { ResultExtensions } from '@src/foundation/results';
import { object, string } from '@src/foundation/validators';
import { afterEach, describe, expect, it } from 'vitest';
import { defineComponent, h, nextTick, type Component, type VNode } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import type { FieldBinding } from '@src/foundation/primitives/formControlContext';
import { useFieldArray, type AppForm, type AppFormOptions, type FormEngine } from '@src/formsEngine';
import { houseFormEngine } from '@src/formsEngine/adapters/house';
import { tanstackFormEngine } from '@src/formsEngine/adapters/tanstack';
import { Field, TextInput } from '@src/presentation/forms';

/*
 * The bound presentation `Field`: `form.field(path)` hands the engine's field over as data, the `Field` renders its
 * chrome (one `FormControlProvider`) from it and gives it back through the default slot. Every case runs under both
 * mounted Vue adapters.
 */

interface Profile {
  readonly slug: string;
}

const wrappers: VueWrapper[] = [];

afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
});

async function settle(): Promise<void> {
  for (let index = 0; index < 30; index += 1) await Promise.resolve();
  await nextTick();
}

interface Mounted {
  readonly form: AppForm<Profile>;
  readonly wrapper: VueWrapper;
}

/** Mounts one bound `Field` around a `TextInput`; `fieldProps` lands on the `Field`, next to `field`. */
function mountBound(
  engine: FormEngine,
  options: Partial<AppFormOptions<Profile>> = {},
  fieldProps: Record<string, unknown> = {},
): Mounted {
  let form!: AppForm<Profile>;
  const wrapper = mount(
    defineComponent({
      setup() {
        form = engine.useAppForm<Profile>({
          defaultValues: { slug: '' },
          onSubmit: async () => ResultExtensions.ok(undefined),
          ...options,
        });
        return (): VNode =>
          h(
            // A generic SFC needs the cast to go through `h()`.
            Field as Component,
            { label: 'Slug', ...fieldProps, field: form.field('slug') },
            {
              default: ({ field }: { field: FieldBinding<string> }) =>
                h(TextInput, {
                  modelValue: field.value,
                  'onUpdate:modelValue': (next: string) => (field.value = next),
                  onBlur: field.onBlur,
                }),
            },
          );
      },
    }),
    { attachTo: document.body },
  );
  wrappers.push(wrapper);
  return { form, wrapper };
}

for (const [name, engine] of [
  ['house', houseFormEngine],
  ['tanstack', tanstackFormEngine],
] as const) {
  describe(`${name} bound Field`, () => {
    it('form.field returns one object per path across commits', async () => {
      const { form } = mountBound(engine);
      const before = form.field('slug');
      form.setValue('slug', 'x');
      await settle();
      expect(form.field('slug')).toBe(before);
      expect(before.value).toBe('x');
    });

    it('a bound Field mounts one FormControlProvider', async () => {
      const { wrapper } = mountBound(engine);
      await settle();
      expect(wrapper.findAllComponents({ name: 'FormControlProvider' })).toHaveLength(1);
    });

    it("v-model on the slot's field writes the form value", async () => {
      const { form, wrapper } = mountBound(engine);
      await wrapper.get('input').setValue('abc');
      await settle();
      expect(form.values.slug).toBe('abc');
    });

    it("a bound Field shows the field's errors and marks the control", async () => {
      const { form, wrapper } = mountBound(engine, { schema: object({ slug: string().min(1) }), validateOn: 'blur' });
      await settle();
      expect(wrapper.find('p[id$="-error"]').exists()).toBe(false);

      const input = wrapper.get('input');
      await input.trigger('blur');
      // The tanstack facade mounts no TanStack field, so its blur pass validates nothing: a scoped validate seeds it.
      if (name === 'tanstack') await form.validate({ fields: ['slug'] });
      await settle();

      const callout = wrapper.get('p[id$="-error"]');
      expect(callout.text()).not.toBe('');
      expect(input.attributes('aria-invalid')).toBe('true');
      expect(input.attributes('aria-describedby')?.split(' ')).toContain(callout.attributes('id'));
    });

    it("the form's isDisabled locks a bound Field", async () => {
      const locked = mountBound(engine, { isDisabled: true });
      expect(locked.wrapper.get('input').attributes('disabled')).toBeDefined();

      const overridden = mountBound(engine, { isDisabled: true }, { isDisabled: false });
      expect(overridden.wrapper.get('input').attributes('disabled')).toBeDefined();

      const open = mountBound(engine, { isDisabled: false });
      expect(open.wrapper.get('input').attributes('disabled')).toBeUndefined();
    });

    it('an error prop overrides the field’s errors', async () => {
      const { form, wrapper } = mountBound(
        engine,
        { schema: object({ slug: string().min(1) }), validateOn: 'blur' },
        { error: 'Taken' },
      );
      await settle();
      await wrapper.get('input').trigger('blur');
      if (name === 'tanstack') await form.validate({ fields: ['slug'] });
      await settle();
      expect(form.field('slug').errors).not.toHaveLength(0);
      const callouts = wrapper.findAll('p[id$="-error"]');
      expect(callouts).toHaveLength(1);
      expect(callouts[0]!.text()).toBe('Taken');
    });

    it('useFieldArray field(index, name) binds the row path', async () => {
      interface Row {
        readonly name: string;
      }
      interface Sheet {
        readonly rows: ReadonlyArray<Row>;
      }
      let form!: AppForm<Sheet>;
      const wrapper = mount(
        defineComponent({
          setup() {
            form = engine.useAppForm<Sheet>({
              defaultValues: { rows: [{ name: 'a' }, { name: 'b' }] },
              onSubmit: async () => ResultExtensions.ok(undefined),
            });
            const rows = useFieldArray<Row>(form, 'rows');
            return (): VNode =>
              h(
                'div',
                rows.rows.map((row) =>
                  h(
                    Field as Component,
                    { key: row.key, field: rows.field(row.index, 'name') },
                    {
                      default: ({ field }: { field: FieldBinding<string> }) =>
                        h(TextInput, {
                          modelValue: field.value,
                          'onUpdate:modelValue': (next: string) => (field.value = next),
                        }),
                    },
                  ),
                ),
              );
          },
        }),
        { attachTo: document.body },
      );
      wrappers.push(wrapper);
      await wrapper.findAll('input')[1]!.setValue('zed');
      await settle();
      expect(form.values.rows[1]!.name).toBe('zed');
      expect(form.values.rows[0]!.name).toBe('a');
    });
  });
}
