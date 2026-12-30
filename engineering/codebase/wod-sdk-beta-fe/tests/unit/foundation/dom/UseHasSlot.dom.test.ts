import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { computed, defineComponent, h, nextTick, ref } from 'vue';
import { useHasSlot } from '@src/foundation/dom';

/** Reads its slot through a computed, as the components do. */
const Probe = defineComponent({
  name: 'Probe',
  setup() {
    const hasNote = useHasSlot('note');
    const label = computed(() => (hasNote.value ? 'note' : 'none'));
    return () => h('p', label.value);
  },
});

/** Mounts a parent that fills the slot while `isFilled` holds, as a `v-if` on the slot's template does. */
function mountHost(isFilled: boolean) {
  const shown = ref(isFilled);
  const wrapper = mount(
    defineComponent({ setup: () => () => h(Probe, null, shown.value ? { note: () => 'text' } : {}) }),
  );
  return { shown, wrapper };
}

describe('useHasSlot', () => {
  it('is true at mount for a filled slot, and false for an empty one', () => {
    expect(mountHost(true).wrapper.text()).toBe('note');
    expect(mountHost(false).wrapper.text()).toBe('none');
  });

  it('follows a slot added after mount', async () => {
    const { shown, wrapper } = mountHost(false);
    shown.value = true;
    await nextTick();
    expect(wrapper.text()).toBe('note');
  });

  it('follows a slot removed after mount', async () => {
    const { shown, wrapper } = mountHost(true);
    shown.value = false;
    await nextTick();
    expect(wrapper.text()).toBe('none');
  });
});
