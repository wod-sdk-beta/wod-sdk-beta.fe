import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, nextTick, shallowRef, type Component } from 'vue';
import { userEvent } from 'vitest/browser';
import { SortDirection } from '@src/foundation/selection';
import { DataTable, type DataTableColumn } from '@src/presentation/display/dataTable';
import '@src/index.css';

interface Player {
  readonly id: string;
  readonly score: number;
}

const columns: ReadonlyArray<DataTableColumn<Player>> = [
  { key: 'id', header: 'Player', accessor: (row) => row.id },
  { key: 'score', header: 'Score', accessor: (row) => row.score, isSortable: true },
];

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

/** Mounts a table sorted by score, its scores held by the caller and each score drawn as an input. */
function mountScores(props: Record<string, unknown> = {}) {
  const data = shallowRef<ReadonlyArray<Player>>([
    { id: 'ada', score: 1 },
    { id: 'bo', score: 2 },
    { id: 'cy', score: 3 },
  ]);
  wrapper = mount(
    defineComponent({
      setup: () => () =>
        h(
          DataTable as unknown as Component,
          {
            columns,
            data: data.value,
            getKey: (row: Player) => row.id,
            defaultSortBy: { columnKey: 'score', direction: SortDirection.Asc },
            ...props,
          },
          {
            cell: ({ row, column }: { row: Player; column: DataTableColumn<Player> }) =>
              column.key === 'score' ? h('input', { 'aria-label': row.id, 'data-score': row.score }) : row.id,
          },
        ),
    }),
    { attachTo: document.body },
  );
  return { data, input: (id: string) => document.querySelector<HTMLInputElement>(`input[aria-label=${id}]`)! };
}

const order = (): Array<string> =>
  [...document.querySelectorAll('tbody tr')].map((row) => row.firstElementChild!.textContent!.trim());

describe('DataTable focus', () => {
  it('stays on the sort button through a sort', async () => {
    mountScores();
    const sort = document.querySelector<HTMLButtonElement>('thead button')!;
    sort.focus();
    await userEvent.keyboard('{Enter}');
    await expect.poll(order).toEqual(['cy', 'bo', 'ada']);
    expect(document.activeElement).toBe(sort);
  });

  it('stays in a cell whose row a new value moves', async () => {
    const { data, input } = mountScores();
    const field = input('ada');
    field.focus();
    data.value = data.value.map((row) => (row.id === 'ada' ? { ...row, score: 9 } : row));
    await nextTick();
    expect(order()).toEqual(['bo', 'cy', 'ada']);
    expect(document.activeElement).toBe(field);
    expect(field.dataset.score).toBe('9');
  });

  it('stays on a clickable row that a new value moves', async () => {
    const { data } = mountScores({ onRowClick: () => {} });
    const row = document.querySelector<HTMLElement>('tbody tr')!;
    row.focus();
    data.value = data.value.map((player) => (player.id === 'ada' ? { ...player, score: 9 } : player));
    await nextTick();
    expect(order()).toEqual(['bo', 'cy', 'ada']);
    expect(document.activeElement).toBe(row);
  });

  it('keeps a half-typed cell when every row object is replaced', async () => {
    const { data, input } = mountScores();
    const field = input('bo');
    await userEvent.type(field, 'dra');
    data.value = data.value.map((row) => ({ ...row }));
    await nextTick();
    expect(input('bo')).toBe(field);
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe('dra');
  });
});
