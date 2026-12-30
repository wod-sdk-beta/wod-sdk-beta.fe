import { describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, nextTick, reactive, shallowRef, type Component, type ComponentPublicInstance } from 'vue';
import { DataGridEditor, DataGridEditorCellType, Field } from '@src/presentation/forms';
import { settle } from '../../../support/Async';

interface Row {
  readonly id: string;
  name: string;
  amount: number | null;
  isPaid: boolean;
  status: string;
}

const row = (id: string, name: string): Row => ({ id, name, amount: 1, isPaid: false, status: 'new' });

const columns = [
  { key: 'name', header: 'Name', accessor: (entry: Row) => entry.name },
  { key: 'amount', header: 'Amount', accessor: (entry: Row) => entry.amount, type: DataGridEditorCellType.Number },
  { key: 'isPaid', header: 'Paid', accessor: (entry: Row) => entry.isPaid, type: DataGridEditorCellType.Boolean },
  {
    key: 'status',
    header: 'Status',
    accessor: (entry: Row) => entry.status,
    type: DataGridEditorCellType.Select,
    options: [
      { value: 'new', label: 'New' },
      { value: 'done', label: 'Done' },
    ],
  },
  { key: 'id', header: 'Id', accessor: (entry: Row) => entry.id, isEditable: false },
];

function mountGrid(props: Record<string, unknown> = {}): VueWrapper {
  return mount(DataGridEditor as unknown as Component, {
    props: { columns, rows: [row('a', 'Ada'), row('b', 'Bea')], getKey: (entry: Row) => entry.id, ...props },
    attachTo: document.body,
  });
}

const press = (wrapper: VueWrapper, key: string) => wrapper.get('table').trigger('keydown', { key });

/** The text of the cell the keyboard cursor is on. */
const activeCell = (wrapper: VueWrapper): string => wrapper.get('td[aria-selected=true]').text();

const changes = (wrapper: VueWrapper) =>
  wrapper.emitted<[Row, string, unknown]>('row-change')?.map(([entry, key, value]) => [entry.id, key, value]);

describe('DataGridEditor cursor', () => {
  it('walks the cells by arrows, Home and End, and stops at the edges', async () => {
    const wrapper = mountGrid();
    await press(wrapper, 'ArrowUp');
    await press(wrapper, 'ArrowLeft');
    expect(activeCell(wrapper)).toBe('Ada');
    await press(wrapper, 'ArrowDown');
    expect(activeCell(wrapper)).toBe('Bea');
    await press(wrapper, 'End');
    expect(activeCell(wrapper)).toBe('b');
    await press(wrapper, 'ArrowRight');
    expect(activeCell(wrapper)).toBe('b');
    await press(wrapper, 'Home');
    expect(activeCell(wrapper)).toBe('Bea');
  });

  it('follows the reading direction in a right-to-left page', async () => {
    const wrapper = mountGrid();
    (wrapper.element as HTMLElement).style.direction = 'rtl';
    (wrapper.get('table').element as HTMLElement).style.direction = 'rtl';
    await press(wrapper, 'ArrowLeft');
    expect(activeCell(wrapper)).toBe('1');
  });

  it('is one tab stop named by its Field, whose cells take no focus of their own', async () => {
    const host = mount(
      {
        render: () =>
          h(Field, { label: 'Payments' }, () =>
            h(DataGridEditor as unknown as Component, {
              columns,
              rows: [row('a', 'Ada')],
              getKey: (entry: Row) => entry.id,
            }),
          ),
      },
      { attachTo: document.body },
    );
    await settle();
    const table = host.get('table');
    expect(document.getElementById(table.attributes('aria-labelledby')!)?.textContent).toContain('Payments');
    expect(host.findAll('[tabindex]').map((node) => node.element)).toEqual([table.element]);
  });

  it('brings its cell into view', async () => {
    const wrapper = mountGrid();
    const shown: Array<string> = [];
    for (const cell of wrapper.findAll('td')) cell.element.scrollIntoView = () => shown.push(cell.text());
    await press(wrapper, 'ArrowDown');
    await press(wrapper, 'ArrowRight');
    expect(shown).toEqual(['Bea', '1']);
  });

  it('leaves the keys of a control in a cell to it', async () => {
    const wrapper = mount(DataGridEditor as unknown as Component, {
      props: { columns, rows: [row('a', 'Ada')], getKey: (entry: Row) => entry.id },
      slots: { cell: () => h('button', 'Open') },
    });
    const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
    wrapper.get('td button').element.dispatchEvent(event);
    await nextTick();
    expect(event.defaultPrevented).toBe(false);
    expect(wrapper.find('td input').exists()).toBe(false);
  });

  it('renders only the rows the cursor leaves and enters', async () => {
    const drawn: Array<string> = [];
    const cell = (entry: Row): string => {
      drawn.push(entry.id);
      return entry.name;
    };
    const rows = ['a', 'b', 'c', 'd'].map((id) => row(id, id));
    const wrapper = mountGrid({
      columns: [{ key: 'name', header: 'Name', accessor: (entry: Row) => entry.name, cell }],
      rows,
    });
    drawn.length = 0;
    await press(wrapper, 'ArrowDown');
    expect(drawn).toEqual(['a', 'b']);
  });

  it('redraws the rows the cursor leaves and enters alone, with a `cell` slot too', async () => {
    const redrawn: Array<string> = [];
    const counter = {
      updated(this: ComponentPublicInstance) {
        if (this.$options.name === 'DataGridEditorRow') redrawn.push((this.$props as { row: Row }).row.id);
      },
    };
    const wrapper = mount(DataGridEditor as unknown as Component, {
      props: { columns, rows: ['a', 'b', 'c', 'd'].map((id) => row(id, id)), getKey: (entry: Row) => entry.id },
      slots: { cell: () => h('b', 'x') },
      global: { mixins: [counter] },
      attachTo: document.body,
    });
    redrawn.length = 0;
    await press(wrapper, 'ArrowDown');
    expect(redrawn.sort()).toEqual(['a', 'b']);
    wrapper.unmount();
  });

  it('keeps the value of a column where the `cell` slot renders nothing', () => {
    const wrapper = mount(DataGridEditor as unknown as Component, {
      props: { columns: columns.slice(0, 2), rows: [row('a', 'Ada')], getKey: (entry: Row) => entry.id },
      slots: { cell: ({ columnIndex }: { columnIndex: number }) => (columnIndex === 0 ? h('b', 'Name!') : null) },
    });
    const [first, second] = wrapper.findAll('td');
    expect(first!.text()).toBe('Name!');
    expect(second!.text()).not.toBe('');
  });

  it('hands the `cell` slot its place as `index` and `columnIndex`', () => {
    const wrapper = mount(DataGridEditor as unknown as Component, {
      props: { columns: columns.slice(0, 2), rows: [row('a', 'Ada'), row('b', 'Bea')], getKey: (e: Row) => e.id },
      slots: { cell: ({ index, columnIndex }: { index: number; columnIndex: number }) => `${index}:${columnIndex}` },
    });
    expect(wrapper.findAll('td').map((cell) => cell.text())).toEqual(['0:0', '0:1', '1:0', '1:1']);
  });

  it('stays inside a grid that shrinks', async () => {
    const wrapper = mountGrid();
    await press(wrapper, 'ArrowDown');
    await wrapper.setProps({ rows: [row('a', 'Ada')] });
    expect(activeCell(wrapper)).toBe('Ada');
  });
});

describe('DataGridEditor editing', () => {
  it('names the cell editor by its column', async () => {
    const wrapper = mountGrid();
    await press(wrapper, 'Enter');
    expect(wrapper.get('td input').attributes('aria-label')).toBe('Name');
    await wrapper.findAll('td')[3]!.trigger('click');
    expect(wrapper.get('td select').attributes('aria-label')).toBe('Status');
  });

  it('commits on Enter, moves down and keeps the keyboard', async () => {
    const wrapper = mountGrid();
    await press(wrapper, 'F2');
    const editor = wrapper.get<HTMLInputElement>('td input');
    expect(document.activeElement).toBe(editor.element);
    await editor.setValue('Eve');
    await editor.trigger('keydown', { key: 'Enter' });
    await nextTick();
    expect(changes(wrapper)).toEqual([['a', 'name', 'Eve']]);
    expect(activeCell(wrapper)).toBe('Bea');
    expect(document.activeElement).toBe(wrapper.get('table').element);
  });

  it('commits on Tab and moves on, and drops the edit on Escape', async () => {
    const wrapper = mountGrid();
    await press(wrapper, 'Enter');
    await wrapper.get('td input').setValue('Eve');
    await wrapper.get('td input').trigger('keydown', { key: 'Tab' });
    expect(activeCell(wrapper)).toBe('1');
    await press(wrapper, 'Enter');
    await wrapper.get('td input').setValue('7');
    await wrapper.get('td input').trigger('keydown', { key: 'Escape' });
    expect(wrapper.find('td input').exists()).toBe(false);
    expect(changes(wrapper)).toEqual([['a', 'name', 'Eve']]);
  });

  it.each([
    [1, 'input', '12.5', 'amount', 12.5],
    [1, 'input', '', 'amount', ''],
    [2, 'select', 'true', 'isPaid', true],
    [3, 'select', 'done', 'status', 'done'],
  ])('reads column %i as its own kind of value', async (index, tag, text, key, value) => {
    const wrapper = mountGrid();
    await wrapper.findAll('td')[index]!.trigger('click');
    await wrapper.get(`td ${tag}`).setValue(text);
    if (tag === 'input') await wrapper.get('td input').trigger('blur');
    expect(changes(wrapper)).toEqual([['a', key, value]]);
  });

  it('emits the value of the picked option in its own type', async () => {
    const options = [
      { value: 1, label: 'One' },
      { value: 2, label: 'Two' },
    ];
    const type = DataGridEditorCellType.Select;
    const amount = { key: 'amount', header: 'Amount', accessor: (entry: Row) => entry.amount, type, options };
    const wrapper = mountGrid({ columns: [amount] });
    await wrapper.get('td').trigger('click');
    await wrapper.get('td select').setValue('2');
    expect(changes(wrapper)).toEqual([['a', 'amount', 2]]);
  });

  it('reports nothing for a cell the reader opened and left as it was', async () => {
    const wrapper = mountGrid({ rows: [{ ...row('a', 'Ada'), amount: null }, row('b', 'Bea')] });
    for (const index of [0, 1]) {
      await wrapper.findAll('td')[index]!.trigger('click');
      await wrapper.get('td input').trigger('blur');
      expect(wrapper.find('td input').exists()).toBe(false);
    }
    await press(wrapper, 'Home');
    await press(wrapper, 'Enter');
    await wrapper.get('td input').trigger('keydown', { key: 'Enter' });
    expect(activeCell(wrapper)).toBe('Bea');
    expect(changes(wrapper)).toBeUndefined();
  });

  it('commits nothing of a half-typed number: a key leaves it open as invalid, a blur drops it', async () => {
    const wrapper = mountGrid();
    await wrapper.findAll('td')[1]!.trigger('click');
    const editor = wrapper.get<HTMLInputElement>('td input');
    await editor.setValue('12');
    Object.defineProperty(editor.element, 'validity', { value: { badInput: true } });
    await editor.setValue('');
    await editor.trigger('keydown', { key: 'Enter' });
    expect(editor.attributes('aria-invalid')).toBe('true');
    await editor.trigger('blur');
    expect(wrapper.find('td input').exists()).toBe(false);
    expect(changes(wrapper)).toBeUndefined();
  });

  it('shows the label of a picked choice, and says yes and no in words', () => {
    const cells = mountGrid().findAll('td');
    expect(cells[3]!.text()).toBe('New');
    expect(cells[2]!.get('[aria-hidden]').text()).toBe('·');
    expect(cells[2]!.text()).toContain('false');
  });

  it('opens no editor for a column that is not editable', async () => {
    const wrapper = mountGrid();
    await wrapper.findAll('td')[4]!.trigger('click');
    expect(activeCell(wrapper)).toBe('a');
    expect(wrapper.find('td input').exists()).toBe(false);
  });

  it('drops the edit when its row changes in place', async () => {
    const rows = reactive([row('a', 'Ada'), row('b', 'Bea')]);
    const wrapper = mountGrid({ rows });
    await press(wrapper, 'Enter');
    await wrapper.get('td input').setValue('draft');
    rows[1]!.name = 'Bella';
    await nextTick();
    expect(wrapper.find('td input').exists()).toBe(true);
    rows[0]!.name = 'Alan';
    await nextTick();
    expect(wrapper.find('td input').exists()).toBe(false);
    expect(document.activeElement).toBe(wrapper.get('table').element);
    expect(changes(wrapper)).toBeUndefined();
  });

  it('hands `getKey` a row and its place, and follows an edited row by a numeric key', async () => {
    const asked: Array<[string, number]> = [];
    const wrapper = mountGrid({
      getKey: (entry: Row, index: number): number => {
        asked.push([entry.id, index]);
        return entry.id.charCodeAt(0);
      },
    });
    expect(asked).toContainEqual(['b', 1]);
    await press(wrapper, 'Enter');
    await wrapper.get('td input').setValue('Eve');
    await wrapper.setProps({ rows: [row('b', 'Bea'), row('a', 'Ada')] });
    await wrapper.get('td input').trigger('keydown', { key: 'Enter' });
    expect(changes(wrapper)).toEqual([['a', 'name', 'Eve']]);
  });

  it('reads no field that no column shows', async () => {
    let reads = 0;
    const heavy = (id: string): Row =>
      Object.defineProperty(row(id, id), 'history', {
        enumerable: true,
        get: () => {
          reads += 1;
          return [];
        },
      });
    /* Rows come from a host: `mount` itself walks the props it is given. */
    const rows = shallowRef([heavy('a'), heavy('b')]);
    const wrapper = mount({
      render: () =>
        h(DataGridEditor as unknown as Component, { columns, rows: rows.value, getKey: (entry: Row) => entry.id }),
    });
    rows.value = [heavy('b'), heavy('a'), heavy('c')];
    await nextTick();
    await press(wrapper, 'Enter');
    rows.value = [heavy('a'), heavy('b')];
    await nextTick();
    expect(reads).toBe(0);
  });
});
