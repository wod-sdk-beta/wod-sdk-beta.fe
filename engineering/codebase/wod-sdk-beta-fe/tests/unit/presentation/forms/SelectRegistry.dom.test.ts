import { expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, ref, type Component } from 'vue';
import SelectPicker from '@src/presentation/forms/selectPicker/SelectPicker.vue';
import SelectPickerItem from '@src/presentation/forms/selectPicker/SelectPickerItem.vue';
import ListboxPicker from '@src/presentation/forms/listboxPicker/ListboxPicker.vue';
import { useSelectContext } from '@src/presentation/forms/selectPicker/SelectPickerContext';

it('removes replaced option keys from search and closed-trigger navigation', async () => {
  const key = ref('old');
  const visible = ref(true);
  const Probe = defineComponent({
    setup() {
      const context = useSelectContext();
      return () => h('output', context.items.map((item) => item.value).join(','));
    },
  });
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(SelectPicker as Component, {}, () => [
          h(Probe),
          h(ListboxPicker as Component, {}, () =>
            visible.value ? h(SelectPickerItem, { value: key.value, label: key.value }) : null,
          ),
        ]),
    }),
  );
  await wrapper.vm.$nextTick();
  expect(wrapper.get('output').text()).toBe('old');
  key.value = 'new';
  await wrapper.vm.$nextTick();
  expect(wrapper.get('output').text()).toBe('new');
  visible.value = false;
  await wrapper.vm.$nextTick();
  expect(wrapper.get('output').text()).toBe('');
});
