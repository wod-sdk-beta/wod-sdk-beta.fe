import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import {
  defineComponent,
  h,
  nextTick,
  reactive,
  ref,
  shallowRef,
  type Component,
  type ComponentPublicInstance,
} from 'vue';
import { DataTable, type DataTableColumn } from '@src/presentation/display';

interface Person {
  readonly id: string;
  name: string;
  readonly team: string;
}

const people: ReadonlyArray<Person> = Array.from({ length: 12 }, (_, index) => ({
  id: `p${index}`,
  name: `Name ${index}`,
  team: `Team ${index}`,
}));

const columns: ReadonlyArray<DataTableColumn<Person>> = [
  { key: 'name', header: 'Name', accessor: (row) => row.name, isSortable: true },
  { key: 'team', header: 'Team', accessor: (row) => row.team },
];

const getKey = (row: Person): string => row.id;

/** Counts `updated` hooks by component name, so a test reads how much of the table one change redraws. */
function updateCounter() {
  const counts: Record<string, number> = {};
  return {
    counts,
    mixin: {
      updated(this: ComponentPublicInstance) {
        const name = (this.$options as { name?: string }).name ?? 'anonymous';
        counts[name] = (counts[name] ?? 0) + 1;
      },
    },
    reset(): void {
      for (const name of Object.keys(counts)) delete counts[name];
    },
  };
}

function mountCounted(props: Record<string, unknown>, slots: Record<string, unknown> = {}) {
  const counter = updateCounter();
  const wrapper = mount(DataTable as unknown as Component, {
    props: { columns, data: people, getKey, ...props },
    slots,
    attachTo: document.body,
    global: { mixins: [counter.mixin] },
  });
  return { wrapper, counter };
}

const cellTexts = (wrapper: VueWrapper): Array<string> =>
  [...(wrapper.element as HTMLElement).parentElement!.querySelectorAll('tbody td')].map(
    (cell) => cell.textContent?.trim() ?? '',
  );

describe('DataTable render cost', () => {
  it('redraws only the row whose selection changes', async () => {
    const { wrapper, counter } = mountCounted({ selectionMode: 'multiple' });
    counter.reset();
    await wrapper.findAll('tbody input[type=checkbox]')[3]!.setValue(true);
    await nextTick();
    expect(wrapper.findAll('tbody tr')[3]!.attributes('aria-selected')).toBe('true');
    expect(counter.counts.TableRow).toBe(1);
    expect(counter.counts.TableCell).toBe(3);
  });

  it('redraws one row on a selection change, with a `cell` slot too', async () => {
    const { wrapper, counter } = mountCounted({ selectionMode: 'multiple' }, { cell: () => h('b', 'x') });
    counter.reset();
    await wrapper.findAll('tbody input[type=checkbox]')[3]!.setValue(true);
    await nextTick();
    expect([counter.counts.DataTableRow, counter.counts.TableRow, counter.counts.TableCell]).toEqual([1, 1, 3]);
  });

  it('redraws only the row that expands', async () => {
    const { wrapper, counter } = mountCounted({}, { expanded: () => 'detail' });
    counter.reset();
    await wrapper.findAll('tbody button[aria-expanded]')[3]!.trigger('click');
    expect(wrapper.findAll('[data-detail-row]')).toHaveLength(1);
    expect(counter.counts.TableRow ?? 0).toBeLessThanOrEqual(1);
    expect(counter.counts.TableCell ?? 0).toBeLessThanOrEqual(3);
  });
});

describe('DataTable slot content', () => {
  it('keeps the column value where the cell slot renders nothing', () => {
    const wrapper = mount(DataTable as unknown as Component, {
      props: { columns, data: people.slice(0, 1), getKey },
      slots: {
        cell: ({ row, column }: { row: Person; column: DataTableColumn<Person> }) =>
          column.key === 'name' ? h('b', row.name.toUpperCase()) : null,
      },
      attachTo: document.body,
    });
    expect(cellTexts(wrapper)).toEqual(['NAME 0', 'Team 0']);
  });

  it('follows a row mutated in place', async () => {
    const data = reactive([{ id: 'p0', name: 'Cleo', team: 'Core' }]);
    const wrapper = mount(DataTable as unknown as Component, {
      props: { columns, data, getKey },
      attachTo: document.body,
    });
    data[0]!.name = 'Ada';
    await nextTick();
    expect(cellTexts(wrapper)).toEqual(['Ada', 'Core']);
  });

  it('redraws a plain row of a shallow list once its object is replaced', async () => {
    const list = shallowRef([{ id: 'p0', name: 'Cleo', team: 'Core' }]);
    const wrapper = mount(
      defineComponent({
        setup: () => () => h(DataTable as unknown as Component, { columns, data: list.value, getKey }),
      }),
      { attachTo: document.body },
    );
    list.value[0]!.name = 'Ada';
    list.value = [...list.value];
    await nextTick();
    expect(cellTexts(wrapper)).toEqual(['Cleo', 'Core']);
    list.value = list.value.map((row) => ({ ...row }));
    await nextTick();
    expect(cellTexts(wrapper)).toEqual(['Ada', 'Core']);
  });

  it('redraws the cells and detail rows when a render-function parent passes new slots', async () => {
    const version = ref(1);
    const wrapper = mount(
      defineComponent({
        setup: () => () => {
          const label = `v${version.value}`;
          return h(
            DataTable as unknown as Component,
            { columns, data: people.slice(0, 1), getKey, defaultExpanded: ['p0'] },
            { cell: () => label, expanded: () => `detail ${label}` },
          );
        },
      }),
      { attachTo: document.body },
    );
    version.value = 2;
    await nextTick();
    expect(cellTexts(wrapper)).toEqual(['', 'v2', 'v2', 'detail v2']);
  });

  it('redraws the cells when a template parent’s loop variable changes', async () => {
    const groups = shallowRef([{ id: 1, tag: 'old' }]);
    const wrapper = mount(
      defineComponent({
        components: { DataTable: DataTable as unknown as Component },
        setup: () => ({ groups, columns, data: people.slice(0, 1), getKey }),
        template: `
          <div>
            <DataTable v-for="group in groups" :key="group.id" :columns="columns" :data="data" :get-key="getKey">
              <template #cell="{ column }">{{ group.tag }} {{ column.key }}</template>
              <template #header="{ column }">{{ group.tag }} {{ column.header }}</template>
            </DataTable>
          </div>`,
      }),
      { attachTo: document.body },
    );
    groups.value = [{ id: 1, tag: 'new' }];
    await nextTick();
    expect(cellTexts(wrapper)).toEqual(['new name', 'new team']);
    expect(wrapper.findAll('thead th').map((cell) => cell.text())).toEqual(['new Name', 'new Team']);
  });
});
