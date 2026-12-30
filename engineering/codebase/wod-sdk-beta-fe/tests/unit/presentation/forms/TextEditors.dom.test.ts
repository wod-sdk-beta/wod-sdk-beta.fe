import { describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { Marked } from 'marked';
import { h, nextTick, type Component } from 'vue';
import { LocaleProvider } from '@src/foundation/i18n';
import {
  CodeEditor,
  Field,
  JsonEditor,
  JsonEditorMode,
  MarkdownEditor,
  MarkdownEditorView,
} from '@src/presentation/forms';
import { settle } from '../../../support/Async';

function render(component: Component, props: Record<string, unknown> = {}): VueWrapper {
  return mount(component, { props, attachTo: document.body });
}

/** Mounts an editor inside a `Field` and hands the editor back. */
function renderInField(component: Component, field: Record<string, unknown>, props: Record<string, unknown> = {}) {
  const host = mount(
    { render: () => h(Field, { label: 'Body', ...field }, () => h(component, props)) },
    { attachTo: document.body },
  );
  return host.getComponent(component) as VueWrapper;
}

/** Selects part of the text and returns the box. */
function select(wrapper: VueWrapper, start: number, end = start): HTMLTextAreaElement {
  const box = wrapper.get('textarea').element as HTMLTextAreaElement;
  box.focus();
  box.setSelectionRange(start, end);
  return box;
}

/** Types past a native lock, as a script or a browser extension can. */
function forceInput(node: Element, text: string): void {
  (node as HTMLInputElement).value = text;
  node.dispatchEvent(new Event('input', { bubbles: true }));
}

const last = (wrapper: VueWrapper): unknown => wrapper.emitted('update:modelValue')?.at(-1)?.[0];

const locks: ReadonlyArray<[string, Record<string, unknown>]> = [
  ['disabled', { isDisabled: true }],
  ['read-only', { isReadOnly: true }],
];

describe.each([
  ['MarkdownEditor', MarkdownEditor as Component, ['Edit', 'Split', 'Preview'], 'update:view', MarkdownEditorView.Edit],
  ['JsonEditor', JsonEditor as Component, ['Tree', 'Text'], 'update:mode', JsonEditorMode.Text],
])('the view switch of %s', (editor, component, words, event, other) => {
  const buttons = (wrapper: VueWrapper) => wrapper.findAll('button[aria-pressed]');

  it('is a group of toggle buttons in words, one pressed', () => {
    const wrapper = render(component);
    expect(wrapper.find('[role=radio]').exists()).toBe(false);
    expect(buttons(wrapper).map((button) => button.text())).toEqual(words);
    expect(buttons(wrapper).filter((button) => button.attributes('aria-pressed') === 'true')).toHaveLength(1);
  });

  it.each([['open', {}], ...locks])('switches in an %s Field, and ignores a second press', async (_state, flags) => {
    const wrapper = renderInField(component, flags);
    await settle();
    const pressed = buttons(wrapper).find((button) => button.attributes('aria-pressed') === 'true')!;
    await pressed.trigger('click');
    expect(wrapper.emitted(event)).toBeUndefined();
    await buttons(wrapper)
      .find((button) => button.text().toLowerCase() === other)!
      .trigger('click');
    expect(wrapper.emitted(event)).toEqual([[other]]);
  });

  it('speaks the language of the page', () => {
    const wrapper = mount({
      render: () => h(LocaleProvider, { messages: { [`${editor}.${other}`]: 'Anders' } }, () => h(component)),
    });
    expect(buttons(wrapper).map((button) => button.text())).toContain('Anders');
  });
});

describe('MarkdownEditor', () => {
  it('builds its renderer once, not at every key press', async () => {
    const built = vi.spyOn(Marked.prototype, 'use');
    const wrapper = render(MarkdownEditor);
    for (const text of ['a', '**ab**', 'abc']) await wrapper.get('textarea').setValue(text);
    expect(wrapper.get('.prose').text()).toBe('abc');
    expect(built).toHaveBeenCalledTimes(1);
  });

  it('does not read the whole preview out at every key press', () => {
    expect(render(MarkdownEditor).find('[aria-live]').exists()).toBe(false);
  });

  it.each([
    ['Bold', 'say hello', 4, 9, 'say **hello**', 'hello'],
    ['Heading 1', 'one\ntwo', 5, 5, 'one\n# two', 'two'],
    ['List', 'one\ntwo', 1, 6, '- one\n- two', 'one\n- two'],
    ['Heading 2', '\nbody', 0, 0, '## \nbody', ''],
  ])('applies %s to the selection of %j', async (name, text, start, end, result, selected) => {
    const wrapper = render(MarkdownEditor, { defaultValue: text });
    const box = select(wrapper, start, end);
    await wrapper.get(`button[aria-label="${name}"]`).trigger('click');
    await settle();
    expect(last(wrapper)).toBe(result);
    expect(document.activeElement).toBe(box);
    expect(box.value.slice(box.selectionStart, box.selectionEnd)).toBe(selected);
  });

  it('submits its source in every view, the preview included', () => {
    for (const view of Object.values(MarkdownEditorView)) {
      const props = { name: 'body', defaultValue: '# Hi', defaultView: view };
      const wrapper = mount({ render: () => h('form', h(MarkdownEditor as Component, props)) });
      expect(new FormData(wrapper.get('form').element as HTMLFormElement).getAll('body'), view).toEqual(['# Hi']);
    }
  });

  it('is one tab stop of formats that the arrow keys walk', async () => {
    const wrapper = render(MarkdownEditor);
    const buttons = wrapper.findAll<HTMLButtonElement>('[role=toolbar] button').map((button) => button.element);
    await settle();
    expect(buttons.filter((button) => button.tabIndex === 0)).toEqual([buttons[0]]);
    buttons[0]!.focus();
    buttons[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    await settle();
    expect(document.activeElement).toBe(buttons[1]);
    expect(buttons.filter((button) => button.tabIndex === 0)).toEqual([buttons[1]]);
  });

  it('formats the selected words of a text with Windows line breaks', async () => {
    const wrapper = render(MarkdownEditor, { modelValue: 'one\r\ntwo\r\nthree' });
    select(wrapper, 4, 7);
    await wrapper.get('button[aria-label="Bold"]').trigger('click');
    expect(last(wrapper)).toBe('one\n**two**\nthree');
  });

  it('offers no formatting while the source is off screen', () => {
    const wrapper = render(MarkdownEditor, { defaultView: MarkdownEditorView.Preview });
    for (const button of wrapper.findAll('[role=toolbar] button')) expect(button.attributes('disabled')).toBeDefined();
  });
});

describe('CodeEditor indenting', () => {
  const tab = (wrapper: VueWrapper, shiftKey = false) =>
    wrapper.get('textarea').trigger('keydown', { key: 'Tab', shiftKey });

  it.each([
    ['indents at the caret', 'ab', 1, 1, false, {}, 'a  b', 3, 3],
    ['indents every selected line', 'a\nb\nc', 0, 3, false, {}, '  a\n  b\nc', 2, 7],
    ['leaves the selection before the step of a line it only touches', 'a\nb', 0, 2, false, {}, '  a\n  b', 2, 4],
    ['outdents every selected line', '  a\n    b', 3, 9, true, {}, 'a\n  b', 1, 5],
    ['outdents a line that starts with less than a step', ' a', 2, 2, true, {}, 'a', 1, 1],
    ['uses a tab character', 'a', 0, 0, false, { isTabIndented: true }, '\ta', 1, 1],
    ['uses its own step', 'a', 0, 0, false, { tabSize: 4 }, '    a', 4, 4],
    ['keeps a leading blank line', '\n  a', 0, 4, false, {}, '  \n    a', 2, 8],
  ])('%s', async (_name, text, start, end, isShift, props, result, nextStart, nextEnd) => {
    const wrapper = render(CodeEditor, { defaultValue: text, ...props });
    const box = select(wrapper, start, end);
    await tab(wrapper, isShift);
    await settle();
    expect(last(wrapper)).toBe(result);
    expect([box.selectionStart, box.selectionEnd]).toEqual([nextStart, nextEnd]);
  });

  it('indents the line of the caret in a text with Windows line breaks, which it does not count twice', async () => {
    const wrapper = render(CodeEditor, { modelValue: 'a\r\nb\r\nc' });
    select(wrapper, 4);
    await tab(wrapper);
    expect(last(wrapper)).toBe('a\nb\n  c');
    expect(wrapper.get('[aria-hidden]').text()).toBe('1\n2\n3');
  });

  it('changes nothing when there is nothing to outdent', async () => {
    const wrapper = render(CodeEditor, { defaultValue: 'a' });
    select(wrapper, 1);
    await tab(wrapper, true);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('joins the description of its Field to the way out', async () => {
    const wrapper = renderInField(CodeEditor, { helper: 'Runs nightly' }, { 'aria-describedby': 'extra' });
    await settle();
    const ids = wrapper.get('textarea').attributes('aria-describedby')!.split(' ');
    const text = ids.map((id) => document.getElementById(id)?.textContent).join(' ');
    expect(ids).toContain('extra');
    expect(text).toContain('Runs nightly');
    expect(text).toContain('Press Escape');
  });
});

describe.each(locks)('a %s Field', (_name, flags) => {
  it('keeps the Markdown source', async () => {
    const wrapper = renderInField(MarkdownEditor, flags, { defaultValue: 'text' });
    await settle();
    for (const button of wrapper.findAll('[role=toolbar] button')) (button.element as HTMLElement).click();
    forceInput(wrapper.get('textarea').element, 'other');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('keeps the code', async () => {
    const wrapper = renderInField(CodeEditor, flags, { defaultValue: 'text' });
    await settle();
    await wrapper.get('textarea').trigger('keydown', { key: 'Tab' });
    forceInput(wrapper.get('textarea').element, 'other');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('keeps the JSON document in both views', async () => {
    const text = renderInField(JsonEditor, flags, { defaultValue: { a: 1 }, defaultMode: JsonEditorMode.Text });
    await settle();
    const box = text.get('textarea');
    await box.trigger('focus');
    await box.trigger('blur');
    forceInput(box.element, '{"a":2}');
    await box.trigger('blur');
    expect(text.emitted('update:modelValue')).toBeUndefined();

    const tree = renderInField(JsonEditor, flags, { defaultValue: { a: 1 } });
    await settle();
    (tree.findAll('li li button')[0]!.element as HTMLElement).click();
    await nextTick();
    expect(tree.find('li input').exists()).toBe(false);
  });
});

describe('JsonEditor text view', () => {
  const mountText = (value: unknown) => render(JsonEditor, { defaultValue: value, defaultMode: JsonEditorMode.Text });

  it('reports nothing when the reader leaves an untouched text', async () => {
    const wrapper = mountText({ a: 1 });
    await wrapper.get('textarea').trigger('blur');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('reads an edited text back, and writes it out evenly', async () => {
    const wrapper = mountText({ a: 1 });
    await wrapper.get('textarea').setValue('{"a":2}');
    await wrapper.get('textarea').trigger('blur');
    await settle();
    expect(last(wrapper)).toEqual({ a: 2 });
    expect((wrapper.get('textarea').element as HTMLTextAreaElement).value).toBe('{\n  "a": 2\n}');
  });

  it('shows the document again when its owner declines the edit', async () => {
    const wrapper = render(JsonEditor, { modelValue: { a: 1 }, mode: JsonEditorMode.Text });
    await wrapper.get('textarea').setValue('{"a":2}');
    await wrapper.get('textarea').trigger('blur');
    await settle();
    expect((wrapper.get('textarea').element as HTMLTextAreaElement).value).toBe('{\n  "a": 1\n}');
  });

  it.each([
    ['no JSON', '{', 'Not valid JSON.'],
    [
      'JSON with a number of more digits than a number keeps',
      '{"id":12345678901234567890}',
      'The number 12345678901234567890 would lose digits.',
    ],
  ])('marks and explains a text that is %s, and drops it on Escape', async (_name, text, problem) => {
    const wrapper = mountText({ a: 1 });
    const box = wrapper.get('textarea');
    await box.setValue(text);
    await box.trigger('blur');
    expect(box.attributes('aria-invalid')).toBe('true');
    expect(wrapper.get('[role=alert]').text()).toContain(problem);
    expect(document.getElementById(box.attributes('aria-describedby')!)?.textContent).toContain(problem);
    await box.trigger('keydown', { key: 'Escape' });
    expect(box.attributes('aria-invalid')).toBeUndefined();
    expect((box.element as HTMLTextAreaElement).value).toContain('"a": 1');
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('keeps an Escape that drops an edit from the dialog around it, and no other', async () => {
    const wrapper = mountText({ a: 1 });
    const box = wrapper.get('textarea');
    const escape = () => {
      const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
      box.element.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(escape()).toBe(false);
    await box.setValue('{');
    expect(escape()).toBe(true);
    expect(escape()).toBe(false);
  });

  it('keeps an unfinished text while the tree is on show, until the document changes there', async () => {
    const wrapper = mountText({ a: 'old' });
    const show = (mode: string) =>
      wrapper
        .findAll('button[aria-pressed]')
        .find((button) => button.text() === mode)!
        .trigger('click');
    const text = () => (wrapper.get('textarea').element as HTMLTextAreaElement).value;
    await wrapper.get('textarea').setValue('{"a":');
    await wrapper.get('textarea').trigger('blur');
    await show('Tree');
    expect(wrapper.find('[role=alert]').exists()).toBe(false);
    await show('Text');
    expect(text()).toBe('{"a":');
    expect(wrapper.find('[role=alert]').exists()).toBe(true);

    await show('Tree');
    await wrapper.findAll('li li button')[0]!.trigger('click');
    await settle();
    await wrapper.get('li input').setValue('new');
    await wrapper.get('li input').trigger('keydown', { key: 'Enter' });
    await show('Text');
    expect(text()).toBe('{\n  "a": "new"\n}');
    expect(wrapper.find('[role=alert]').exists()).toBe(false);
  });
});

describe('JsonEditor document', () => {
  it('submits its text under its name in both views', () => {
    for (const mode of Object.values(JsonEditorMode)) {
      const props = { name: 'payload', defaultValue: { a: [1, null] }, defaultMode: mode };
      const wrapper = mount({ render: () => h('form', h(JsonEditor as Component, props)) });
      const data = new FormData(wrapper.get('form').element as HTMLFormElement);
      expect([...data], mode).toEqual([['payload', '{"a":[1,null]}']]);
    }
  });

  it('starts as an empty object, or as the null it is given', () => {
    const rowName = (props: Record<string, unknown>) =>
      render(JsonEditor, props).get('[role=treeitem]').attributes('aria-label');
    expect(rowName({})).toBe('Object(0)');
    expect(rowName({ defaultValue: null })).toBe('null');
  });
});

describe('JsonEditor tree view', () => {
  /** Opens the editor of the document's only leaf. */
  async function editLeaf(value: unknown): Promise<{ wrapper: VueWrapper; box: HTMLInputElement }> {
    const wrapper = render(JsonEditor, { defaultValue: { leaf: value } });
    await wrapper.findAll('li li button')[0]!.trigger('click');
    await settle();
    return { wrapper, box: wrapper.get<HTMLInputElement>('li input').element };
  }

  const key = (box: HTMLElement, name: string, init: KeyboardEventInit = {}) =>
    box.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true, ...init }));

  /* A browser blurs a focused element it removes. */
  const removeFocused = (box: HTMLElement) => box.dispatchEvent(new FocusEvent('blur'));

  it('puts the keyboard in the value it opens, and gives it back', async () => {
    const { wrapper, box } = await editLeaf('old');
    expect(document.activeElement).toBe(box);
    key(box, 'Escape');
    await settle();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('"leaf": "old"');
    expect(wrapper.find('li input').exists()).toBe(false);
  });

  it('names the path of the whole document by the provider’s word for its root', () => {
    const messages = { 'JsonEditorTreeNode.root': 'Wurzel', 'JsonEditorTreeNode.copyPath': 'Pfad {path} kopieren' };
    const host = mount(
      { render: () => h(LocaleProvider, { messages }, () => h(JsonEditor, { defaultValue: { a: 1 } })) },
      { attachTo: document.body },
    );
    expect(host.find('[aria-label="Pfad Wurzel kopieren"]').exists()).toBe(true);
    expect(host.find('[aria-label="Pfad a kopieren"]').exists()).toBe(true);
  });

  it('is one tab stop whose rows the keys walk, open, close and edit', async () => {
    const wrapper = render(JsonEditor, { defaultValue: { list: [1, { deep: true }], name: 'x' } });
    const stops = () => wrapper.findAll('[role=tree] [tabindex="0"]').map((node) => node.attributes('aria-label'));
    const press = async (name: string) => {
      key(document.activeElement as HTMLElement, name);
      await settle();
      return document.activeElement?.getAttribute('aria-label');
    };
    expect(stops()).toEqual(['Object(2)', 'Copy path root']);
    wrapper.get<HTMLElement>('[role=treeitem]').element.focus();

    expect(await press('ArrowUp')).toBe('Object(2)');
    expect(await press('ArrowRight')).toBe('"list": Array(2)');
    expect(stops()).toEqual(['"list": Array(2)', 'Copy path list']);
    expect(await press('ArrowDown')).toBe('0: 1');
    expect(await press('ArrowDown')).toBe('1: Object(1)');
    expect(document.activeElement?.getAttribute('aria-expanded')).toBe('false');
    expect(await press('ArrowRight')).toBe('1: Object(1)');
    expect(document.activeElement?.getAttribute('aria-expanded')).toBe('true');
    expect(await press('ArrowRight')).toBe('"deep": true');
    expect(document.activeElement?.getAttribute('aria-level')).toBe('4');
    expect(await press('ArrowLeft')).toBe('1: Object(1)');
    expect(await press('ArrowLeft')).toBe('1: Object(1)');
    expect(await press('ArrowLeft')).toBe('"list": Array(2)');
    expect(await press('End')).toBe('"name": "x"');
    expect(await press('Enter')).toBe('Edit value');
    await press('Escape');
    expect(await press('Home')).toBe('Object(2)');
  });

  it('keeps a tab stop when the row that had it goes', async () => {
    const wrapper = render(JsonEditor, { modelValue: { a: { b: 1 } } });
    const stops = () => wrapper.findAll('[role=treeitem][tabindex="0"]').map((node) => node.attributes('aria-label'));
    await wrapper.findAll('[role=treeitem]').at(-1)!.trigger('focusin');
    expect(stops()).toEqual(['"b": 1']);
    await wrapper.findAll('button[aria-label=Collapse]').at(-1)!.trigger('click');
    expect(stops()).toEqual(['"a": Object(1)']);
    await wrapper.setProps({ modelValue: { c: 1 } });
    await settle();
    expect(stops()).toEqual(['Object(1)']);
  });

  it('keeps the line breaks of a text it edits: Shift and Enter adds one, Enter commits', async () => {
    const wrapper = render(JsonEditor, { defaultValue: { leaf: 'one\ntwo' } });
    await wrapper.findAll('li li button')[0]!.trigger('click');
    await settle();
    const box = wrapper.get<HTMLTextAreaElement>('li textarea').element;
    forceInput(box, `${box.value}!`);
    key(box, 'Enter', { shiftKey: true });
    expect(last(wrapper)).toBeUndefined();
    key(box, 'Enter');
    expect(last(wrapper)).toEqual({ leaf: 'one\ntwo!' });
  });

  it('commits once on Enter', async () => {
    const { wrapper, box } = await editLeaf('old');
    forceInput(box, 'new');
    key(box, 'Enter');
    removeFocused(box);
    await settle();
    expect(wrapper.emitted('update:modelValue')).toEqual([[{ leaf: 'new' }]]);
  });

  it('keeps the old value on Escape', async () => {
    const { wrapper, box } = await editLeaf('old');
    forceInput(box, 'new');
    key(box, 'Escape');
    removeFocused(box);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it.each([
    [1, '2.5', { leaf: 2.5 }],
    [1, '', undefined],
    [1, 'Infinity', undefined],
    [1, 'one', undefined],
    [1, '12345678901234567890', undefined],
    [true, 'false', { leaf: false }],
    [true, 'no', undefined],
    [null, 'text', undefined],
    ['same', 'same', undefined],
  ])('reads %j edited to %j', async (value, text, result) => {
    const { wrapper, box } = await editLeaf(value);
    forceInput(box, text);
    key(box, 'Enter');
    expect(last(wrapper)).toEqual(result);
  });

  it('names the tree by its Field, or by the caller', async () => {
    const inField = renderInField(JsonEditor, {});
    await settle();
    const labelId = inField.get('[role=tree]').attributes('aria-labelledby')!;
    expect(document.getElementById(labelId)?.textContent).toContain('Body');
    const alone = mount(JsonEditor, { attrs: { 'aria-label': 'Payload' } });
    expect(alone.get('[role=tree]').attributes('aria-label')).toBe('Payload');
    expect(alone.attributes('aria-label')).toBeUndefined();
  });
});
