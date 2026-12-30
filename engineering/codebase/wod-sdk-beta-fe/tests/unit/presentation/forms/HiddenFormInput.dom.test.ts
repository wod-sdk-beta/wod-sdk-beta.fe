import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, useTemplateRef } from 'vue';
import HiddenFormInput from '@src/presentation/forms/HiddenFormInput.vue';
import { useFieldControl, type FieldControlProps } from '@src/presentation/forms/UseFieldControl';
import { useNativeFormReset, type FormElementHandle } from '@src/presentation/forms/UseNativeFormReset';

type Value = string | ReadonlyArray<string> | null;

/** Mounts a control that submits `value` inside the form `own`, or outside every form while `form` names one. */
function mountControl(value: Value, props: FieldControlProps & { name?: string } = { name: 'plan' }, form?: string) {
  const reset = vi.fn();
  const Control = defineComponent({
    inheritAttrs: false,
    setup() {
      const control = useFieldControl(props, { owned: ['form'] });
      useNativeFormReset(useTemplateRef<FormElementHandle>('formInput'), reset);
      return () => h('div', [h(HiddenFormInput, { ref: 'formInput', control, name: props.name, value })]);
    },
  });
  const wrapper = mount(
    {
      render: () =>
        h('main', [
          h('form', { id: 'own' }, form ? [] : [h(Control)]),
          h('form', { id: 'other' }),
          form ? h(Control, { form }) : null,
        ]),
    },
    { attachTo: document.body },
  );
  const formOf = (id: string): HTMLFormElement => wrapper.get<HTMLFormElement>(`#${id}`).element;
  return { submitted: (id = 'own') => new FormData(formOf(id)).getAll('plan'), formOf, reset };
}

describe('HiddenFormInput', () => {
  it.each<[string, Value, Array<string>]>([
    ['a single value once', 'pro', ['pro']],
    ['an empty value, so a server can tell it was cleared', null, ['']],
    ['a set under one repeated name', ['a', 'b,c'], ['a', 'b,c']],
    ['nothing for an empty set', [], []],
  ])('submits %s', (_name, value, expected) => {
    expect(mountControl(value).submitted()).toEqual(expected);
  });

  it('submits nothing without a name or while disabled', () => {
    expect(mountControl('pro', {}).submitted()).toEqual([]);
    expect(mountControl('pro', { name: 'plan', isDisabled: true }).submitted()).toEqual([]);
    expect(mountControl('pro', { name: 'plan', isReadOnly: true }).submitted()).toEqual(['pro']);
  });

  it('belongs to the form its control names', () => {
    const { submitted } = mountControl('pro', { name: 'plan' }, 'other');
    expect(submitted('own')).toEqual([]);
    expect(submitted('other')).toEqual(['pro']);
  });

  it.each([{}, { name: 'plan' }])('anchors the native reset of its form with props %o', async (props) => {
    const { formOf, reset } = mountControl('pro', props);
    formOf('other').reset();
    await nextTick();
    expect(reset).not.toHaveBeenCalled();
    formOf('own').reset();
    await nextTick();
    expect(reset).toHaveBeenCalledOnce();
  });
});
