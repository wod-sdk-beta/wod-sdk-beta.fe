import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { TwoColumnLayout } from '@src/presentation/layout';

function mountLayout(props: Record<string, unknown> = {}): VueWrapper {
  return mount(TwoColumnLayout, {
    props,
    slots: { aside: () => h('span', 'Filters'), default: () => h('span', 'Results') },
    attachTo: document.body,
  });
}

/** Reads the width the aside is given from the breakpoint up. */
function asideWidthOf(wrapper: VueWrapper): string {
  return (wrapper.element.children[0] as HTMLElement).style.getPropertyValue('--two-column-aside-width');
}

describe('TwoColumnLayout (FE3-15)', () => {
  it('renders neutral divs: no second main landmark and no unnamed aside inside an app shell', () => {
    const wrapper = mountLayout();

    expect(wrapper.find('main').exists()).toBe(false);
    expect(wrapper.find('aside').exists()).toBe(false);
    expect(wrapper.element.children).toHaveLength(2);
  });

  it('opts in to the main and aside landmarks through asideAs and mainAs', () => {
    const wrapper = mountLayout({ asideAs: 'aside', mainAs: 'main', asideLabel: 'Filters' });

    expect(wrapper.find('main').text()).toBe('Results');
    expect(wrapper.find('aside').attributes('aria-label')).toBe('Filters');
  });

  it('names the aside only when it is a landmark', () => {
    expect(mountLayout({ asideLabel: 'Filters' }).find('[aria-label]').exists()).toBe(false);
    expect(mountLayout({ asideAs: 'aside' }).find('aside').attributes('aria-label')).toBeUndefined();
  });

  it('takes the aside width as a CSS length or a pixel number, 16rem by default', () => {
    expect(asideWidthOf(mountLayout())).toBe('16rem');
    expect(asideWidthOf(mountLayout({ asideWidth: '20rem' }))).toBe('20rem');
    expect(asideWidthOf(mountLayout({ asideWidth: 320 }))).toBe('320px');
  });

  it('reverses the row from its breakpoint for an end aside', () => {
    const wrapper = mountLayout({ breakpoint: 'lg', asideSide: 'end' });

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['flex-col', 'lg:flex-row-reverse']));
    expect(wrapper.classes()).not.toContain('md:flex-row');
  });
});
