import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { FilePicker } from '@src/presentation/forms';
import { settle } from '../../../support/Async';
import '@src/index.css';

/* A live file list and a drag that carries one need a real browser. */

let wrapper: VueWrapper | undefined;
afterEach(() => wrapper?.unmount());

const text = (name: string): File => new File(['x'], name, { type: 'text/plain' });
const image = (name: string): File => new File(['x'], name, { type: 'image/png' });

const button = (): HTMLButtonElement => wrapper!.element.querySelector('button')!;
const sent = (): Array<string> =>
  (new FormData(wrapper!.element as HTMLFormElement).getAll('photo') as Array<File>).map((file) => file.name);

/** Mounts a picker in a form and returns the names of each pick it reports. */
function open(props: Record<string, unknown> = {}): Array<ReadonlyArray<string>> {
  const picks: Array<ReadonlyArray<string>> = [];
  const onFilesChange = (files: ReadonlyArray<File>) => picks.push(files.map((file) => file.name));
  wrapper = mount(
    { render: () => h('form', [h(FilePicker, { ...props, onFilesChange })]) },
    { attachTo: document.body },
  );
  return picks;
}

/** Sends one step of a drag that carries the files over a part of the picker. */
async function drag(name: string, files: ReadonlyArray<File>, target: Element = button()): Promise<DragEvent> {
  const dataTransfer = new DataTransfer();
  for (const file of files) dataTransfer.items.add(file);
  const event = new DragEvent(name, { bubbles: true, cancelable: true, dataTransfer });
  target.dispatchEvent(event);
  await settle();
  return event;
}

describe('a file dropped on a FilePicker', () => {
  it('is picked, on the button or on the text beside it, instead of opened in place of the page', async () => {
    const picks = open({ preview: 'No file yet' });
    expect((await drag('dragover', [text('a.txt')])).defaultPrevented).toBe(true);
    expect((await drag('drop', [text('a.txt')])).defaultPrevented).toBe(true);
    await drag('drop', [text('a.txt')], button().parentElement!.lastElementChild!);
    expect(picks).toEqual([['a.txt'], ['a.txt']]);
  });

  it('goes with the form of a named picker, in place of what it held', async () => {
    const picks = open({ name: 'photo' });
    await drag('drop', [text('a.txt')]);
    await drag('drop', [text('b.txt')]);
    expect([picks, sent()]).toEqual([[['a.txt'], ['b.txt']], ['b.txt']]);
  });

  it('leaves out a folder, which a drop carries as a file of a few bytes', async () => {
    const picks = open({ name: 'photo' });
    /* A script cannot put a folder in a `DataTransfer`, so the event says what a browser would. */
    const dropWith = async (...names: ReadonlyArray<string>): Promise<void> => {
      const files = names.map(text);
      const items = files.map((file) => ({
        kind: 'file',
        type: file.type,
        webkitGetAsEntry: () => ({ isDirectory: file.name === 'folder', name: file.name }),
      }));
      const event = new DragEvent('drop', { bubbles: true, cancelable: true });
      Object.defineProperty(event, 'dataTransfer', { value: { items, files } });
      button().dispatchEvent(event);
      await settle();
    };
    await dropWith('folder');
    expect([picks, sent()]).toEqual([[], ['']]);
    await dropWith('folder', 'a.txt');
    expect([picks, sent()]).toEqual([[['a.txt']], ['a.txt']]);
  });

  it('follows `accept` and `multiple`', async () => {
    const files = [text('a.txt'), image('b.png'), image('c.png')];
    let picks = open({ accept: 'image/*', name: 'photo' });
    await drag('drop', files);
    expect([picks, sent()]).toEqual([[['b.png']], ['b.png']]);
    await drag('drop', [text('a.txt')]);
    expect([picks, sent()], 'a refused file dropped the held one').toEqual([[['b.png']], ['b.png']]);
    wrapper!.unmount();

    picks = open({ accept: 'image/*', multiple: true });
    await drag('drop', files);
    expect(picks).toEqual([['b.png', 'c.png']]);
  });

  it.each(['isDisabled', 'isReadOnly'])('is refused with %s, and what is held stays', async (lock) => {
    const picks = open({ [lock]: true, name: 'photo' });
    await drag('dragenter', [text('a.txt')]);
    expect(button().dataset.dragState).toBe('idle');
    /* A browser opens a file that nobody refuses in place of the page. */
    expect((await drag('drop', [text('a.txt')])).defaultPrevented).toBe(true);
    expect(picks).toEqual([]);
  });

  it('shows on the button what the drop would do, until the drag leaves', async () => {
    open({ accept: 'image/*', preview: 'No file yet' });
    const look = (): string => getComputedStyle(button()).borderTopColor;
    button().style.transition = 'none';
    const idle = look();
    await drag('dragenter', [image('b.png')]);
    const over = look();
    expect(button().dataset.dragState).toBe('over');
    await drag('dragleave', [image('b.png')]);
    expect([button().dataset.dragState, look()]).toEqual(['idle', idle]);
    await drag('dragenter', [text('a.txt')]);
    expect(button().dataset.dragState).toBe('reject');
    expect(new Set([idle, over, look()]).size).toBe(3);
  });
});

it('has a button that says what is picked', async () => {
  open({ preview: 'photo.png' });
  await settle();
  const described = button().getAttribute('aria-describedby')?.split(' ') ?? [];
  expect(described.map((id) => document.getElementById(id)?.textContent?.trim())).toEqual(['photo.png']);
});
