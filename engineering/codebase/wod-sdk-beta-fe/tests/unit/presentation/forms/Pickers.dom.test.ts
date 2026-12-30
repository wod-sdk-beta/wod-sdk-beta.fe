import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { nextTick, type Component } from 'vue';
import { BuiltInFonts, FontPicker, MarkdownEditor, ReactionPicker } from '@src/presentation/forms';
import { settle } from '../../../support/Async';

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});

function render(component: unknown, props: Record<string, unknown> = {}): VueWrapper {
  const wrapper = mount(component as Component, { props, attachTo: document.body });
  return wrapper;
}

function key(target: Element, name: string): void {
  target.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }));
}

describe('FontPicker', () => {
  function options(): Array<HTMLElement> {
    return [...document.querySelectorAll<HTMLElement>('[role=option]')];
  }

  it('names its search, walks the fonts by arrow and picks one', async () => {
    const wrapper = render(FontPicker, { 'aria-label': 'Heading font' });
    expect(wrapper.get('button').text()).toBeTruthy();
    await wrapper.get('button').trigger('click');
    await settle();
    const search = document.querySelector<HTMLInputElement>('input[type=search]')!;
    expect(search.getAttribute('aria-label')).toBe('Search fonts…');
    expect(document.activeElement).toBe(search);
    const active = (): number => options().findIndex((row) => row.id === search.getAttribute('aria-activedescendant'));
    const walk = async (name: string): Promise<number> => {
      key(search, name);
      await settle();
      return active();
    };
    expect(options()[active()]!.getAttribute('aria-selected')).toBe('true');
    expect(await walk('ArrowDown')).toBe(1);
    expect(await walk('End')).toBe(options().length - 1);
    expect(await walk('Home')).toBe(0);
    expect(await walk('ArrowDown')).toBe(1);
    expect(document.activeElement).toBe(search);
    key(search, 'Enter');
    await settle();
    expect(wrapper.emitted('update:modelValue')).toEqual([[BuiltInFonts[1]!.family]]);
    expect(wrapper.get('button').text()).toBe(BuiltInFonts[1]!.name);
  });

  it('filters by name and says when nothing matches', async () => {
    const wrapper = render(FontPicker);
    await wrapper.get('button').trigger('click');
    await settle();
    const search = document.querySelector<HTMLInputElement>('input[type=search]')!;
    search.value = 'zzz-no-font';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(options().filter((row) => row.getAttribute('aria-disabled') !== 'true')).toHaveLength(0);
    expect(options().map((row) => row.textContent?.trim())).toEqual(['No fonts match.']);
  });
});

describe('ReactionPicker', () => {
  it('is one tab stop that the arrows move, naming each reaction', async () => {
    const onMore = vi.fn();
    const wrapper = render(ReactionPicker, { emojis: ['👍', '❤️', '🎉'], modelValue: ['❤️'], onMore });
    const buttons = (): Array<HTMLButtonElement> => [
      ...(wrapper.element as HTMLElement).querySelectorAll<HTMLButtonElement>('button'),
    ];
    expect(buttons().map((button) => button.tabIndex)).toEqual([0, -1, -1, -1]);
    expect(buttons()[1]!.getAttribute('aria-label')).toBe('React with ❤️');
    expect(buttons()[1]!.getAttribute('aria-pressed')).toBe('true');
    buttons()[0]!.focus();
    key(buttons()[0]!, 'ArrowRight');
    await nextTick();
    expect(document.activeElement).toBe(buttons()[1]);
    expect(buttons().map((button) => button.tabIndex)).toEqual([-1, 0, -1, -1]);
    key(buttons()[1]!, 'End');
    await nextTick();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('More reactions');
    key(document.activeElement!, 'ArrowRight');
    await nextTick();
    expect(document.activeElement).toBe(buttons()[0]);
    buttons()[2]!.click();
    expect(wrapper.emitted('update:modelValue')).toEqual([[['❤️', '🎉']]]);
  });
});

describe('MarkdownEditor toolbar', () => {
  it('names each formatting action in words', () => {
    const wrapper = render(MarkdownEditor, { defaultValue: 'Hello' });
    const names = wrapper.findAll('[role=toolbar] button').map((button) => button.attributes('aria-label'));
    expect(names).toEqual(['Heading 1', 'Heading 2', 'Bold', 'Italic', 'Inline code', 'Link', 'List', 'Blockquote']);
  });
});
