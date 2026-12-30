import { describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type Component } from 'vue';
import { Field, FilePicker, FileRejectionReason, FileUploadPicker, type FileRejection } from '@src/presentation/forms';
import { settle } from '../../../support/Async';

const file = (name: string, size = 1, type = 'text/plain'): File => {
  const made = new File(['x'], name, { type });
  Object.defineProperty(made, 'size', { value: size });
  return made;
};

/** Dispatches a drag event that carries files, or the items a browser shows before the drop. */
function drag(wrapper: VueWrapper, name: string, dataTransfer: Record<string, unknown> = {}): DragEvent {
  const event = new Event(name, { bubbles: true, cancelable: true }) as DragEvent;
  Object.defineProperty(event, 'dataTransfer', { value: { items: [], files: [], ...dataTransfer } });
  wrapper.get('[role=button]').element.dispatchEvent(event);
  return event;
}

/** Returns the last pick as names: the accepted, then the rejected with their reasons. */
function lastPick(wrapper: VueWrapper): unknown {
  const pick = wrapper.emitted('files-change')?.at(-1) as [Array<File>, Array<FileRejection>] | undefined;
  return pick && [pick[0].map((entry) => entry.name), pick[1].map((entry) => [entry.file.name, entry.reason])];
}

describe('FilePicker files-change', () => {
  const change = async (files: ReadonlyArray<File>): Promise<unknown> => {
    const wrapper = mount(FilePicker);
    Object.defineProperty(wrapper.get('input').element, 'files', { value: files });
    await wrapper.get('input').trigger('change');
    return wrapper.emitted('files-change');
  };

  it('hands the picked files over as an array, and an empty one for a cleared choice', async () => {
    const picked = file('a.txt');

    expect(await change([picked])).toEqual([[[picked]]]);
    expect(await change([])).toEqual([[[]]]);
  });
});

describe('FileUploadPicker', () => {
  it.each<[string, Record<string, unknown>, ReadonlyArray<File>, unknown]>([
    [
      'type, size and count while it takes many',
      { multiple: true, accept: '.txt', maxSize: 10, maxFiles: 1 },
      [file('a.txt'), file('b.png', 1, 'image/png'), file('c.txt', 11), file('d.txt')],
      [
        ['a.txt'],
        [
          ['b.png', FileRejectionReason.Type],
          ['c.txt', FileRejectionReason.Size],
          ['d.txt', FileRejectionReason.Count],
        ],
      ],
    ],
    [
      'every file past the first while it takes one',
      { maxFiles: 5 },
      [file('a.txt'), file('b.txt')],
      [['a.txt'], [['b.txt', FileRejectionReason.Count]]],
    ],
    ['nothing without limits', { multiple: true }, [file('a'), file('b')], [['a', 'b'], []]],
  ])('refuses %s', (_name, props, files, result) => {
    const wrapper = mount(FileUploadPicker, { props });
    drag(wrapper, 'drop', { files });
    expect(lastPick(wrapper)).toEqual(result);
  });

  it('shows what a drag would do, and forgets it once the drag leaves', async () => {
    const wrapper = mount(FileUploadPicker, { props: { accept: 'image/*' } });
    const state = () => wrapper.get('[role=button]').attributes('data-drag-state');
    const items = (type: string) => ({ items: [{ kind: 'file', type }] });
    expect(state()).toBe('idle');
    drag(wrapper, 'dragenter', items('image/png'));
    await settle();
    expect(state()).toBe('over');
    drag(wrapper, 'dragenter', items('text/plain'));
    await settle();
    expect(state()).toBe('reject');
    expect(wrapper.get('[role=button]').attributes('data-invalid')).toBeDefined();
    drag(wrapper, 'dragleave');
    drag(wrapper, 'dragleave');
    await settle();
    expect(state()).toBe('idle');
  });

  it('opens the dialog on a click, Enter and Space, and holds no second control inside its button', async () => {
    const wrapper = mount(FileUploadPicker, { attachTo: document.body });
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => undefined);
    const zone = wrapper.get('[role=button]');
    await zone.trigger('click');
    await zone.trigger('keydown', { key: 'Enter' });
    await zone.trigger('keydown', { key: ' ' });
    await zone.trigger('keydown', { key: 'a' });
    expect(click).toHaveBeenCalledTimes(3);
    expect(zone.find('input').exists()).toBe(false);
  });

  it('explains itself with a helper line, which may arrive later', async () => {
    expect(
      mount(FileUploadPicker, { props: { helper: 'PNG only' } })
        .get('[role=button]')
        .text(),
    ).toContain('PNG only');
    const wrapper = mount(
      (props: { hasHelper: boolean }) =>
        h(FileUploadPicker, null, props.hasHelper ? { helper: () => 'Up to 2 MB' } : {}),
      { props: { hasHelper: false } },
    );
    await wrapper.setProps({ hasHelper: true });
    expect(wrapper.get('[role=button]').text()).toContain('Up to 2 MB');
  });

  it('refuses a drop while locked, which a browser would open in place of the page, and forgets the drag', async () => {
    const wrapper = mount(FileUploadPicker);
    drag(wrapper, 'dragenter');
    await settle();
    expect(wrapper.get('[role=button]').attributes('data-drag-state')).toBe('over');
    await wrapper.setProps({ isReadOnly: true });
    expect(wrapper.get('[role=button]').attributes('data-drag-state')).toBe('idle');
    const over = drag(wrapper, 'dragover');
    expect([over.defaultPrevented, over.dataTransfer!.dropEffect]).toEqual([true, 'none']);
    expect(drag(wrapper, 'drop', { files: [file('a')] }).defaultPrevented).toBe(true);
    expect(wrapper.emitted('files-change')).toBeUndefined();
  });

  it('leaves a drag without files to the page', async () => {
    const wrapper = mount(FileUploadPicker);
    const items = { items: [{ kind: 'string', type: 'text/plain' }] };
    for (const name of ['dragenter', 'dragover', 'dragleave', 'drop'])
      expect(drag(wrapper, name, items).defaultPrevented).toBe(false);
    drag(wrapper, 'dragenter', items);
    await settle();
    expect(wrapper.get('[role=button]').attributes('data-drag-state')).toBe('idle');
    drag(wrapper, 'dragenter');
    await settle();
    expect(wrapper.get('[role=button]').attributes('data-drag-state')).toBe('over');
  });

  it('says how many files it takes, whatever its headline', async () => {
    const wrapper = mount(FileUploadPicker);
    const zone = wrapper.get('[role=button]');
    expect(zone.text()).toContain('Drop a file here');
    expect(zone.text()).toContain('One file only');
    await wrapper.setProps({ label: 'Your passport' });
    expect(zone.text()).toContain('Your passport');
    expect(zone.text()).toContain('One file only');
    await wrapper.setProps({ multiple: true, label: undefined });
    expect(zone.text()).toBe('Drop files here, or click to browse');
  });
});

describe('a FileUploadPicker in a form', () => {
  it('sends nothing, whatever name it is given', () => {
    const wrapper = mount(FileUploadPicker, { attrs: { name: 'scans' } });

    expect(wrapper.get('input[type=file]').attributes('name')).toBeUndefined();
  });
});

describe('FilePicker', () => {
  it('shows a preview that arrives later', async () => {
    const wrapper = mount(
      (props: { hasPreview: boolean }) => h(FilePicker, null, props.hasPreview ? { preview: () => 'photo.png' } : {}),
      { props: { hasPreview: false } },
    );
    expect(wrapper.text()).toBe('Choose file');
    await wrapper.setProps({ hasPreview: true });
    expect(wrapper.text()).toContain('photo.png');
  });
});

describe.each<[string, Component, string]>([
  ['FilePicker', FilePicker, 'button'],
  ['FileUploadPicker', FileUploadPicker, '[role=button]'],
])('%s in a Field', (_name, component, opener) => {
  it('has one tab stop, named by the label and its own text, which takes a focus the label gives the input', async () => {
    const wrapper = mount(
      { render: () => h(Field, { label: 'Photo' }, () => h(component, { label: 'Browse' })) },
      { attachTo: document.body },
    );
    await settle();
    const input = wrapper.get<HTMLInputElement>('input[type=file]');
    const button = wrapper.get<HTMLElement>(opener);
    expect(input.element.tabIndex).toBe(-1);
    input.element.focus();
    expect(document.activeElement).toBe(button.element);
    const name = button
      .attributes('aria-labelledby')!
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent?.trim())
      .join(' ');
    expect(name).toMatch(/^Photo Browse/);
  });

  it('puts the name and the messages on what the reader reaches, and none on the hidden input', async () => {
    const wrapper = mount(
      {
        render: () =>
          h(Field, { label: 'Photo', helper: 'A square one', error: 'Pick one', isRequired: true }, () =>
            h(component, { 'aria-describedby': 'extra' }),
          ),
      },
      { attachTo: document.body },
    );
    await settle();
    const input = wrapper.get('input[type=file]');
    expect(input.attributes('id')).toBe(wrapper.get('label').attributes('for'));
    expect(input.attributes('aria-hidden')).toBe('true');
    for (const name of ['aria-describedby', 'aria-invalid', 'aria-required', 'required', 'aria-labelledby'])
      expect(input.attributes(name), name).toBeUndefined();

    const reached = wrapper.get(opener);
    expect(reached.attributes('aria-invalid')).toBe('true');
    const ids = reached.attributes('aria-describedby')!.split(' ');
    expect(ids).toContain('extra');
    const described = ids.map((id) => document.getElementById(id)?.textContent?.trim()).join(' ');
    expect(described).toContain('Pick one');
    expect(described).toContain('Required');
  });

  it('takes the name the caller gives it on what the reader reaches', async () => {
    const wrapper = mount(component, { props: {}, attrs: { 'aria-label': 'Passport scan' } });

    expect(wrapper.get(opener).attributes('aria-label')).toBe('Passport scan');
    expect(wrapper.get('input[type=file]').attributes('aria-label')).toBeUndefined();
  });
});
