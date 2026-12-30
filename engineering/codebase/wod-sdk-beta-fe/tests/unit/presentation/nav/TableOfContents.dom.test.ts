import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h } from 'vue';
import { TableOfContents } from '@src/presentation/nav';
import { settle } from '../../../support/Async';

const Items = [
  { id: 'intro', label: 'Intro' },
  { id: 'usage', label: 'Usage', depth: 1 },
];

function mountOutline(props: Record<string, unknown> = {}): VueWrapper {
  const article = document.createElement('article');
  article.innerHTML = '<h2 id="intro">Intro</h2><h3 id="usage">Usage</h3>';
  document.body.append(article);
  return mount({ render: () => h(TableOfContents, { items: Items, ...props }) }, { attachTo: document.body });
}

function link(wrapper: VueWrapper, id: string): HTMLAnchorElement {
  return wrapper.get<HTMLAnchorElement>(`a[href="#${id}"]`).element;
}

describe('TableOfContents', () => {
  it('lists entries as hash links indented by depth', () => {
    const wrapper = mountOutline();
    expect(wrapper.get('nav').attributes('aria-label')).toBe('Table of contents');
    expect(link(wrapper, 'usage').parentElement!.style.paddingInlineStart).toBe('12px');
  });

  it('leaves a plain link alone by default', async () => {
    const wrapper = mountOutline();
    await settle();
    const click = new MouseEvent('click', { bubbles: true, cancelable: true });
    link(wrapper, 'usage').dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
  });

  it('follows an entry in place, focusing its heading, when the URL is not its to change', async () => {
    const scroll = vi.fn();
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = scroll;
    onTestFinished(() => {
      Element.prototype.scrollIntoView = original;
    });
    const wrapper = mountOutline({ canUpdateHash: false });
    await settle();
    const before = location.hash;
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, button: 0 });
    link(wrapper, 'usage').dispatchEvent(click);
    expect(click.defaultPrevented).toBe(true);
    expect(location.hash).toBe(before);
    expect(scroll).toHaveBeenCalledWith(expect.objectContaining({ block: 'start' }));
    expect(document.activeElement?.id).toBe('usage');
    expect(document.getElementById('usage')?.getAttribute('tabindex')).toBe('-1');
  });

  it('keeps a modified click, for a new tab or window, as a link', async () => {
    const wrapper = mountOutline({ canUpdateHash: false });
    await settle();
    const click = new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true });
    link(wrapper, 'intro').dispatchEvent(click);
    expect(click.defaultPrevented).toBe(false);
  });
});
