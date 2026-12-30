import { describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, shallowRef } from 'vue';
import { Toolbar, ToolbarButton, ToolbarLink, ToolbarSeparator } from '@src/presentation/actions';
import { settle } from '../../../support/Async';

async function press(key: string): Promise<void> {
  (document.activeElement as HTMLElement).dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
  );
  await settle();
}

describe('Toolbar', () => {
  function mountToolbar(props: Record<string, unknown> = {}): VueWrapper {
    return mount(Toolbar, {
      props,
      attrs: { 'aria-label': 'Formatting' },
      slots: {
        default: () => [
          h(ToolbarButton, { 'data-tool': 'bold' }, () => 'Bold'),
          h(ToolbarButton, { 'data-tool': 'italic' }, () => 'Italic'),
          h(ToolbarSeparator),
          h(ToolbarLink, { href: '#help', 'data-tool': 'help' }, () => 'Help'),
        ],
      },
      attachTo: document.body,
    });
  }

  function tabStops(wrapper: VueWrapper): Array<string> {
    return wrapper
      .findAll('[data-tool]')
      .filter((node) => node.attributes('tabindex') === '0')
      .map((node) => node.attributes('data-tool')!);
  }

  it('is a named toolbar with one roving tab stop that arrows move and wrap', async () => {
    const wrapper = mountToolbar();
    await settle();
    expect(wrapper.get('[role=toolbar]').attributes('aria-label')).toBe('Formatting');
    expect(tabStops(wrapper)).toEqual(['bold']);
    (wrapper.get('[data-tool=bold]').element as HTMLElement).focus();
    await settle();
    await press('ArrowRight');
    expect(document.activeElement?.getAttribute('data-tool')).toBe('italic');
    await press('ArrowRight');
    expect(document.activeElement?.getAttribute('data-tool')).toBe('help');
    await press('End');
    expect(document.activeElement?.getAttribute('data-tool')).toBe('help');
    await press('Home');
    expect(document.activeElement?.getAttribute('data-tool')).toBe('bold');
    expect(tabStops(wrapper)).toEqual(['bold']);
  });

  it('moves with the vertical arrows when vertical', async () => {
    const wrapper = mountToolbar({ orientation: 'vertical' });
    expect(wrapper.get('[role=toolbar]').attributes('aria-orientation')).toBe('vertical');
    (wrapper.get('[data-tool=bold]').element as HTMLElement).focus();
    await settle();
    await press('ArrowDown');
    expect(document.activeElement?.getAttribute('data-tool')).toBe('italic');
  });

  it('forwards attributes and listeners first bound after mount, and drops the ones taken back', async () => {
    const bag = shallowRef<Record<string, unknown>>({});
    const onClick = vi.fn();
    const wrapper = mount(defineComponent({ render: () => h(Toolbar, bag.value) }), { attachTo: document.body });
    const root = () => wrapper.get('[role=toolbar]');

    bag.value = { 'data-late': 'yes', class: 'p-3', onClick };
    await settle();
    expect(root().attributes('data-late')).toBe('yes');
    expect(root().classes()).toContain('p-3');
    expect(root().classes()).not.toContain('p-1');
    await root().trigger('click');
    expect(onClick).toHaveBeenCalledTimes(1);

    bag.value = {};
    await settle();
    expect(root().attributes('data-late')).toBeUndefined();
    expect(root().classes()).toContain('p-1');
  });

  it('exports its parts flat, with no statics on the root', () => {
    for (const part of [ToolbarButton, ToolbarLink, ToolbarSeparator]) expect(part).toBeDefined();
    for (const name of ['Button', 'Link', 'Separator']) expect(Toolbar).not.toHaveProperty(name);
  });
});
