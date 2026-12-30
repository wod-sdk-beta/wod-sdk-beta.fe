import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { h, nextTick, type VNodeChild } from 'vue';
import { TreeViewer, TreeViewerGroup, TreeViewerItem } from '@src/presentation/display';
import { settle } from '../../../support/Async';

function mountTree() {
  return mount(TreeViewer, {
    props: { defaultExpanded: ['src'] },
    slots: {
      default: () =>
        h(TreeViewerGroup, { value: 'src', label: 'src' }, () => h(TreeViewerItem, { value: 'a' }, () => 'a')),
    },
    attachTo: document.body,
  });
}

describe('TreeViewer collapse', () => {
  it('takes a closing branch out of the tab order and the accessibility tree at once', async () => {
    const wrapper = mountTree();
    await settle();
    const pane = wrapper.get('[role=group][class="flex flex-col"]').element.parentElement!.parentElement!;
    expect(pane.hasAttribute('inert')).toBe(false);
    await wrapper.get('[role=treeitem]').trigger('click');
    await nextTick();
    expect(pane.isConnected).toBe(true);
    expect(pane.hasAttribute('inert')).toBe(true);
    expect(pane.getAttribute('aria-hidden')).toBe('true');
  });

  it('exposes the tree element as its handle', async () => {
    const wrapper = mountTree();
    await settle();
    expect((wrapper.vm as unknown as { el: HTMLElement | null }).el).toBe(wrapper.get('[role=tree]').element);
  });
});

describe('TreeViewer keys', () => {
  function row(label: string): HTMLElement {
    return [...document.querySelectorAll<HTMLElement>('[role=treeitem]')].find(
      (node) => node.textContent?.trim() === label,
    )!;
  }

  function mountRows(content: () => VNodeChild, props: Record<string, unknown> = {}) {
    return mount(TreeViewer, { props, slots: { default: content }, attachTo: document.body });
  }

  async function press(target: HTMLElement, key: string): Promise<KeyboardEvent> {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    await settle();
    return event;
  }

  it('mirrors the sideways arrows in a right-to-left tree', async () => {
    mountRows(() =>
      h(TreeViewerGroup, { value: 'src', label: 'src' }, () => h(TreeViewerItem, { value: 'a' }, () => 'a')),
    );
    row('src').style.direction = 'rtl';
    row('src').focus();
    await press(row('src'), 'ArrowRight');
    expect(row('src').getAttribute('aria-expanded')).toBe('false');
    await press(row('src'), 'ArrowLeft');
    expect(row('src').getAttribute('aria-expanded')).toBe('true');
    await press(row('src'), 'ArrowLeft');
    expect(document.activeElement).toBe(row('a'));
    row('a').style.direction = 'rtl';
    await press(row('a'), 'ArrowRight');
    expect(document.activeElement).toBe(row('src'));
  });

  it('leaves the keys of a control inside a row to that control', async () => {
    const wrapper = mountRows(() =>
      h(TreeViewerItem, { value: 'a' }, () => ['a', h('input', { 'aria-label': 'Rename' })]),
    );
    const input = wrapper.get('input').element;
    const events = [await press(input, ' '), await press(input, 'Enter')];
    expect(events.map((event) => event.defaultPrevented)).toEqual([false, false]);
    expect(wrapper.emitted('update:modelValue')).toBeUndefined();
  });

  it('makes the selected leaf the Tab stop', async () => {
    mountRows(() => ['a', 'b'].map((value) => h(TreeViewerItem, { value }, () => value)), { defaultValue: 'b' });
    await settle();
    expect([row('a').tabIndex, row('b').tabIndex]).toEqual([-1, 0]);
  });

  it('opens onto the first enabled child', async () => {
    mountRows(
      () =>
        h(TreeViewerGroup, { value: 'src', label: 'src' }, () => [
          h(TreeViewerItem, { value: 'a', isDisabled: true }, () => 'a'),
          h(TreeViewerItem, { value: 'b' }, () => 'b'),
        ]),
      { defaultExpanded: ['src'] },
    );
    await settle();
    row('src').focus();
    await press(row('src'), 'ArrowRight');
    expect(document.activeElement).toBe(row('b'));
  });
});
