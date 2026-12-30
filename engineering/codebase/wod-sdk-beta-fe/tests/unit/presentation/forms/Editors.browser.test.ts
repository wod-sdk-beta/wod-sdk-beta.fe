import { afterEach, describe, expect, it } from 'vitest';
import { server, userEvent } from 'vitest/browser';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, ref } from 'vue';
import {
  CodeEditor,
  DataGridEditor,
  FilePicker,
  MarkdownEditor,
  RecurrenceEditor,
  RowsField,
  SortableGroup,
  SortableGroupHandle,
  SortableGroupItem,
} from '@src/presentation/forms';
import { settle } from '../../../support/Async';
import '@src/index.css';

/* The undo history, the focus of a moved or removed node, a live file list and a radio group need a real browser. */

let wrapper: VueWrapper | undefined;
afterEach(() => wrapper?.unmount());

const textarea = (): HTMLTextAreaElement => wrapper!.get('textarea').element as HTMLTextAreaElement;

describe('the undo history of a text editor', () => {
  it('takes back an indent on its own, and the typing before it', async () => {
    wrapper = mount(CodeEditor, { props: { defaultValue: 'ab' }, attachTo: document.body });
    textarea().focus();
    textarea().setSelectionRange(2, 2);
    await userEvent.keyboard('c');
    await userEvent.keyboard('{Tab}');
    expect(textarea().value).toBe('abc  ');
    const undone: Array<string> = [];
    while (textarea().value !== 'ab' && undone.length < 2) {
      document.execCommand('undo');
      await settle();
      undone.push(textarea().value);
      expect(wrapper.emitted('update:modelValue')!.at(-1)).toEqual([textarea().value]);
    }
    /* WebKit may join a scripted insert to the typing before it, as on macOS, so one step takes both back. */
    const isJoined = server.browser === 'webkit' && undone.length === 1;
    expect(undone).toEqual(isJoined ? ['ab'] : ['abc', 'ab']);
  });

  it('takes back a mark the toolbar put around a word', async () => {
    wrapper = mount(MarkdownEditor, { props: { defaultValue: 'one two' }, attachTo: document.body });
    textarea().focus();
    textarea().setSelectionRange(0, 3);
    (wrapper.get('button[aria-label=Bold]').element as HTMLElement).click();
    await settle();
    expect(textarea().value).toBe('**one** two');
    textarea().focus();
    document.execCommand('undo');
    await settle();
    expect(textarea().value).toBe('one two');
  });
});

it('keeps the cell under the keyboard in view, and takes the keyboard on a press', async () => {
  const rows = Array.from({ length: 100 }, (_, id) => ({ id }));
  const columns = [{ key: 'id', header: 'Id', accessor: (row: { id: number }) => row.id, isEditable: false }];
  wrapper = mount(
    {
      render: () =>
        h('div', { style: 'height: 200px; overflow: auto' }, [
          h(DataGridEditor<{ id: number }>, { columns, rows, getKey: (row: { id: number }) => String(row.id) }),
        ]),
    },
    { attachTo: document.body },
  );
  await settle();
  const root = wrapper.element as HTMLElement;
  const cells = root.querySelectorAll<HTMLElement>('tbody td');
  await userEvent.click(cells[1]!);
  const table = root.querySelector('table')!;
  expect(document.activeElement).toBe(table);
  for (let press = 0; press < 20; press += 1) await userEvent.keyboard('{ArrowDown}');
  const view = root.getBoundingClientRect();
  const cell = document.getElementById(table.getAttribute('aria-activedescendant')!)!.getBoundingClientRect();
  expect(cell.top).toBeGreaterThanOrEqual(view.top);
  expect(cell.bottom).toBeLessThanOrEqual(view.bottom);
});

it('hands over files that outlive the pick', async () => {
  const picks: Array<ReadonlyArray<File>> = [];
  wrapper = mount(FilePicker, {
    attrs: { onFilesChange: (files: ReadonlyArray<File>) => picks.push(files) },
    attachTo: document.body,
  });
  const input = wrapper.get('input').element as HTMLInputElement;
  for (let pick = 0; pick < 2; pick += 1) await userEvent.upload(input, new File(['x'], 'photo.png'));
  expect(picks.map((files) => files.map((file) => file.name))).toEqual([['photo.png'], ['photo.png']]);
});

it('sends the picked files of a named FilePicker with its form', async () => {
  const picks: Array<ReadonlyArray<string>> = [];
  const isReadOnly = ref(false);
  const onFilesChange = (files: ReadonlyArray<File>) => picks.push(files.map((file) => file.name));
  wrapper = mount(
    { render: () => h('form', [h(FilePicker, { name: 'photo', isReadOnly: isReadOnly.value, onFilesChange })]) },
    { attachTo: document.body },
  );
  const form = wrapper.element as HTMLFormElement;
  const input = form.querySelector('input')!;
  const sent = (): Array<string> => (new FormData(form).getAll('photo') as Array<File>).map((file) => file.name);
  const openDialog = (): boolean => input.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));

  await userEvent.upload(input, new File(['x'], 'photo.png'));
  expect(sent()).toEqual(['photo.png']);
  // An open dialog holds an emptied input, so the same file is a change again; a cancel gives it back.
  openDialog();
  expect(input.files).toHaveLength(0);
  input.dispatchEvent(new Event('cancel'));
  expect(sent()).toEqual(['photo.png']);

  isReadOnly.value = true;
  await settle();
  expect(openDialog()).toBe(false);
  expect(sent()).toEqual(['photo.png']);

  form.reset();
  await settle();
  expect(sent()).toEqual(['']);
  expect(picks).toEqual([['photo.png'], []]);
});

it('keeps the keyboard on the handle of an item it moves either way', async () => {
  const order = ref(['a', 'b', 'c']);
  const move = (from: number, to: number): void => {
    const next = [...order.value];
    next.splice(to, 0, ...next.splice(from, 1));
    order.value = next;
  };
  wrapper = mount(
    {
      render: () =>
        h(SortableGroup, { onReorder: move }, () =>
          order.value.map((key, index) =>
            h(SortableGroupItem, { key, index }, () => h(SortableGroupHandle, { id: key }, () => key)),
          ),
        ),
    },
    { attachTo: document.body },
  );
  document.getElementById('b')!.focus();
  for (const [key, place] of [
    ['ArrowUp', 0],
    ['ArrowDown', 1],
    ['ArrowDown', 2],
    ['ArrowUp', 1],
  ] as const) {
    await userEvent.keyboard(`{${key}}`);
    await settle();
    expect(order.value.indexOf('b')).toBe(place);
    expect(document.activeElement?.id).toBe('b');
  }
});

it('hands the keyboard of a removed row to the row in its place', async () => {
  const keys = ref(['a', 'b', 'c']);
  wrapper = mount(
    {
      render: () =>
        h(
          RowsField,
          {
            label: 'Steps',
            columns: [{ key: 'name', header: 'Name' }],
            rows: keys.value.map((key, index) => ({ key, index })),
            onRemove: (index: number) => (keys.value = keys.value.filter((_, at) => at !== index)),
          },
          { cell: () => h('input') },
        ),
    },
    { attachTo: document.body },
  );
  const name = () => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent?.trim();
  wrapper.get<HTMLElement>('button[aria-label="Remove row 2"]').element.focus();
  await userEvent.keyboard('{Enter}');
  await settle();
  expect([keys.value.join(), name()]).toEqual(['a,c', 'Remove row 2']);
  await userEvent.keyboard('{Enter}');
  await settle();
  expect([keys.value.join(), name()]).toEqual(['a', 'Add row']);
});

it('submits the rule alone, and keeps one choice of how it ends', async () => {
  wrapper = mount(
    { render: () => h('form', h(RecurrenceEditor, { name: 'repeat', defaultValue: { freq: 'DAILY', interval: 1 } })) },
    { attachTo: document.body },
  );
  await settle();
  const form = wrapper.element as HTMLFormElement;
  const radios = [...form.querySelectorAll<HTMLInputElement>('input[type=radio]')];
  expect(radios.length).toBeGreaterThan(1);
  const submitted = () => [...new FormData(form).keys()];
  for (const radio of [...radios].reverse()) {
    radio.click();
    await settle();
    expect(radios.filter((other) => other.checked)).toEqual([radio]);
    expect(submitted()).toEqual(['repeat']);
  }
  await userEvent.click(radios[0]!);
  radios[0]!.focus(); // WebKit leaves a clicked radio unfocused.
  await userEvent.keyboard('{ArrowDown}');
  await settle();
  expect(radios.filter((radio) => radio.checked)).toEqual([radios[1]]);
});
