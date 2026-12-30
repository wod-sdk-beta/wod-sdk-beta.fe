import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type Component } from 'vue';
import { DataTable, type DataTableColumn } from '@src/presentation/display';

interface Person {
  readonly name: string;
}

const people: ReadonlyArray<Person> = [{ name: 'Cleo' }, { name: 'Ada' }, { name: 'Bo' }];
const columns: ReadonlyArray<DataTableColumn<Person>> = [
  { key: 'name', header: 'Name', accessor: (row) => row.name, isSortable: true },
  { key: 'score', header: 'Score', accessor: () => 1 },
];

const wrappers: Array<VueWrapper> = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
});

function mountSorted(props: Record<string, unknown> = {}, slots: Record<string, unknown> = {}): VueWrapper {
  const wrapper = mount(DataTable as unknown as Component, {
    props: { columns, data: people, defaultSortBy: { columnKey: 'name', direction: 'asc' }, ...props },
    slots,
    attachTo: document.body,
  });
  wrappers.push(wrapper);
  return wrapper;
}

describe('DataTable index after sorting', () => {
  it('passes the data index to onRowClick, so data[index] is the clicked row', () => {
    const onRowClick = vi.fn();
    const wrapper = mountSorted({ onRowClick });
    const first = (wrapper.element as HTMLElement).querySelector<HTMLTableRowElement>('tbody tr')!;
    expect(first.textContent).toContain('Ada');
    first.click();
    expect(onRowClick).toHaveBeenCalledWith(people[1], 1);
  });

  it('passes the data index to the cell slot', () => {
    const seen: Array<[string, number]> = [];
    mountSorted(
      {},
      {
        cell: (slotProps: { row: Person; column: DataTableColumn<Person>; index: number }) => {
          if (slotProps.column.key === 'name') seen.push([slotProps.row.name, slotProps.index]);
          return h('span', slotProps.row.name);
        },
      },
    );
    expect(seen.slice(0, 3)).toEqual([
      ['Ada', 1],
      ['Bo', 2],
      ['Cleo', 0],
    ]);
  });
});
