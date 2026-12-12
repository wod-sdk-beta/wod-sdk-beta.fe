import { afterEach, describe, expect, it } from 'vitest';
import { h } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { TwoColumnLayout } from '@src/presentation/layout';

const wrappers: VueWrapper[] = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
});

function mountLayout(props: Record<string, unknown> = {}): VueWrapper {
  const wrapper = mount(TwoColumnLayout, {
    props,
    slots: { aside: () => h('span', 'Filters'), default: () => h('span', 'Results') },
    attachTo: document.body,
  });
  wrappers.push(wrapper);
  return wrapper;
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

  it('stacks below md and sits side by side from md', () => {
    const wrapper = mountLayout();
    const [aside, main] = Array.from(wrapper.element.children) as HTMLElement[];

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['flex-col', 'md:flex-row']));
    expect(aside!.classList.contains('max-md:w-full')).toBe(true);
    expect(aside!.classList.contains('w-64')).toBe(true);
    expect(main!.classList.contains('min-w-0')).toBe(true);
  });

  it('takes the breakpoint, and reverses the row from it for a right aside', () => {
    const wrapper = mountLayout({ breakpoint: 'lg', asideSide: 'right' });

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['flex-col', 'lg:flex-row-reverse']));
    expect(wrapper.classes()).not.toContain('md:flex-row');
    expect((wrapper.element.children[0] as HTMLElement).classList.contains('max-lg:w-full')).toBe(true);
  });
});
