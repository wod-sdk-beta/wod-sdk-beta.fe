import { defineComponent, h, nextTick, ref } from 'vue';
import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { useControlled } from '@src/foundation/state/hooks/UseControlled';
it('seeds defaults exactly once and owns edits while no value is controlled', () => {
  const controlled = ref<string | undefined>(undefined);
  const seed = ref('initial');
  const onChange = vi.fn();
  const state = useControlled({ controlled, default: seed, onChange });
  seed.value = 'later';
  expect(state.isControlled).toBe(false);
  state.setValue('edited');
  state.setValue('edited');
  expect(onChange).toHaveBeenCalledTimes(1);
  expect(state.value.value).toBe('edited');
  state.reset();
  expect(state.value.value).toBe('initial');
});

it('follows a v-model that starts undefined and returns to the default when it is cleared', () => {
  const model = ref<string | undefined>(undefined);
  const state = useControlled({ controlled: model, default: 'seed' });
  expect(state.value.value).toBe('seed');
  model.value = 'from parent';
  expect(state.isControlled).toBe(true);
  expect(state.value.value).toBe('from parent');
  state.setValue('requested');
  expect(state.value.value).toBe('from parent');
  model.value = undefined;
  expect(state.value.value).toBe('seed');
});

it('treats null as a controlled value', () => {
  const state = useControlled<string | null>({ controlled: () => null, default: 'seed' });
  expect(state.isControlled).toBe(true);
  expect(state.value.value).toBeNull();
});

it('a parent bound with v-model to a ref that starts undefined sees the control update', async () => {
  const model = ref<string | undefined>(undefined);
  const Probe = defineComponent({
    props: { modelValue: { type: String, default: undefined } },
    emits: ['update:modelValue'],
    setup(props, { emit }) {
      const ctl = useControlled<string>({
        controlled: () => props.modelValue,
        default: 'seed',
        onChange: (next) => emit('update:modelValue', next),
      });
      return () => h('button', { onClick: () => ctl.setValue('picked') }, ctl.value.value);
    },
  });
  const wrapper = mount({
    render: () => h(Probe, { modelValue: model.value, 'onUpdate:modelValue': (v: string) => (model.value = v) }),
  });
  expect(wrapper.text()).toBe('seed');
  model.value = 'from parent';
  await nextTick();
  expect(wrapper.text()).toBe('from parent');
  await wrapper.get('button').trigger('click');
  expect(model.value).toBe('picked');
  model.value = undefined;
  await nextTick();
  expect(wrapper.text()).toBe('seed');
});
it('keeps controlled writes as requests and returns to the default when the owner clears', () => {
  const controlled = ref<string | undefined>('parent');
  const onChange = vi.fn();
  const state = useControlled({ controlled, default: 'seed', onChange });
  state.setValue('requested');
  expect(state.value.value).toBe('parent');
  expect(onChange).toHaveBeenCalledWith('requested');
  controlled.value = 'accepted';
  expect(state.value.value).toBe('accepted');
  state.reset();
  expect(onChange).toHaveBeenLastCalledWith('seed');
  expect(state.value.value).toBe('accepted');
  controlled.value = undefined;
  expect(state.isControlled).toBe(false);
  expect(state.value.value).toBe('seed');
});

describe('reset under an owner', () => {
  const Probe = defineComponent({
    props: { modelValue: { type: String, default: undefined }, defaultValue: { type: String, default: undefined } },
    emits: ['update:modelValue'],
    setup(props, { emit }) {
      const { value, setValue, reset } = useControlled<string>({
        controlled: () => props.modelValue,
        default: () => props.defaultValue ?? '',
        onChange: (next) => emit('update:modelValue', next),
      });
      return () =>
        h('div', [value.value, h('button', { onClick: () => setValue('edited') }), h('i', { onClick: () => reset() })]);
    },
  });

  /** Edits an owned control, resets it, and returns what the owner then holds. */
  async function resetAfterEdit(initial: string | undefined, props: Record<string, unknown> = {}): Promise<unknown> {
    const model = ref(initial);
    const wrapper = mount({
      render: () =>
        h(Probe, { ...props, modelValue: model.value, 'onUpdate:modelValue': (next: string) => (model.value = next) }),
    });
    await wrapper.get('button').trigger('click');
    expect(model.value).toBe('edited');
    await wrapper.get('i').trigger('click');
    return model.value;
  }

  it('returns to the value the owner started with, as a native input does', async () => {
    expect(await resetAfterEdit('first')).toBe('first');
  });

  it('returns to a default the owner passed, an empty one included', async () => {
    expect(await resetAfterEdit('first', { defaultValue: 'seed' })).toBe('seed');
    expect(await resetAfterEdit('first', { defaultValue: '' })).toBe('');
  });

  it('reads a wrapper forwarding an absent default as none', async () => {
    expect(await resetAfterEdit('first', { defaultValue: undefined })).toBe('first');
  });

  it('returns to the empty value when the owner started with none', async () => {
    expect(await resetAfterEdit(undefined)).toBe('');
  });
});
