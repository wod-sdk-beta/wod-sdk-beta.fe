import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { defineComponent, h } from 'vue';
import { DescriptionGroup, type DescriptionGroupItem } from '@src/presentation/display';

const rowsOf = (root: Element): Array<[string, string]> =>
  [...root.querySelectorAll('dl > div')].map((row) => [
    row.querySelector('dt')!.textContent!.trim(),
    row.querySelector('dd')!.textContent!.trim(),
  ]);

describe('DescriptionGroup', () => {
  it('pairs each term with its value, both open to a slot', () => {
    const items: ReadonlyArray<DescriptionGroupItem> = [{ label: 'Plan', value: 'Pro' }];
    expect(rowsOf(mount(DescriptionGroup, { props: { items } }).element)).toEqual([['Plan', 'Pro']]);
    const slotted = mount(DescriptionGroup, {
      props: { items },
      slots: {
        label: ({ item, index }: { item: DescriptionGroupItem; index: number }) => `${index}. ${item.label}`,
        value: ({ item }: { item: DescriptionGroupItem }) => h('b', String(item.value)),
      },
    });
    expect(rowsOf(slotted.element)).toEqual([['0. Plan', 'Pro']]);
  });

  it('keeps two rows of one label apart, and each value part with its own row', async () => {
    let created = 0;
    const Field = defineComponent({
      setup() {
        created += 1;
        const id = String(created);
        return () => h('i', id);
      },
    });
    const phone = (value: string): DescriptionGroupItem => ({ label: 'Phone', value });
    const name: DescriptionGroupItem = { label: 'Name', value: 'Ada' };
    const wrapper = mount(DescriptionGroup, {
      props: { items: [phone('a'), phone('b'), name] },
      slots: { value: () => h(Field) },
    });
    expect(rowsOf(wrapper.element)).toEqual([
      ['Phone', '1'],
      ['Phone', '2'],
      ['Name', '3'],
    ]);
    await wrapper.setProps({ items: [name, phone('a'), phone('b')] });
    expect(rowsOf(wrapper.element)).toEqual([
      ['Name', '3'],
      ['Phone', '1'],
      ['Phone', '2'],
    ]);
  });
});
