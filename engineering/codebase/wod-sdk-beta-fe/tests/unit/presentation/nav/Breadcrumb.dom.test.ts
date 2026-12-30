import { describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { Breadcrumb } from '@src/presentation/nav';

const Items = [
  { label: 'Library', href: '/library' },
  { label: 'Docs', href: 'https://docs.example.com/' },
  { label: 'Mirror', href: '//mirror.example.com/' },
  { label: 'Current', href: '/library/current' },
];

function mountTrail(onNavigate?: (href: string, event: MouseEvent) => unknown): VueWrapper {
  return mount(Breadcrumb, { props: { items: Items, onNavigate }, attachTo: document.body });
}

/** Clicks the link and reports whether the browser would still follow it; the page itself never leaves. */
function clickThrough(wrapper: VueWrapper, href: string, init: MouseEventInit = {}): boolean {
  let isFollowed = false;
  const guard = (event: MouseEvent): void => {
    isFollowed = !event.defaultPrevented;
    event.preventDefault();
  };
  window.addEventListener('click', guard, { once: true });
  wrapper
    .get(`a[href="${href}"]`)
    .element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, ...init }));
  return isFollowed;
}

describe('Breadcrumb', () => {
  it('links every place but the current one, which it marks', () => {
    const wrapper = mountTrail();
    expect(wrapper.findAll('a').map((link) => link.text())).toEqual(['Library', 'Docs', 'Mirror']);
    expect(wrapper.get('[aria-current="page"]').text()).toBe('Current');
  });

  it('hands a plain click on an in-app link to onNavigate in place of the page load', () => {
    const onNavigate = vi.fn();
    const wrapper = mountTrail(onNavigate);
    expect(clickThrough(wrapper, '/library')).toBe(false);
    expect(onNavigate).toHaveBeenCalledExactlyOnceWith('/library', expect.any(MouseEvent));
  });

  it.each([
    ['a new-tab click', '/library', { metaKey: true }],
    ['an address on another origin', 'https://docs.example.com/', {}],
    ['a protocol-relative address', '//mirror.example.com/', {}],
  ])('leaves %s to the browser', (_name, href, init) => {
    const onNavigate = vi.fn();
    const wrapper = mountTrail(onNavigate);
    expect(clickThrough(wrapper, href, init)).toBe(true);
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('keeps two places of the same name apart when the trail changes', async () => {
    const wrapper = mount(Breadcrumb, { props: { items: [{ label: 'Home' }, { label: 'Docs' }] } });
    await wrapper.setProps({ items: [{ label: 'Reports' }, { label: 'Reports' }, { label: 'June' }] });
    expect(wrapper.findAll('li:not([aria-hidden])').map((item) => item.text())).toEqual(['Reports', 'Reports', 'June']);
  });

  it('stays a plain link without onNavigate', () => {
    expect(clickThrough(mountTrail(), '/library')).toBe(true);
  });
});
