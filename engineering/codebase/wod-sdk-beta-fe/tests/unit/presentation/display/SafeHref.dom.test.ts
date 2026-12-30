import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { CardLink, StatCard } from '@src/presentation/display';

const Unsafe = 'javascript:alert(1)';

describe('a card href keeps to navigation schemes', () => {
  it('gives a CardLink no address for a script URL', () => {
    const link = mount(CardLink, { props: { href: Unsafe }, slots: { default: () => 'Shop' } }).get('a');
    expect(link.attributes('href')).toBeUndefined();
  });

  it('keeps a CardLink relative address', () => {
    const link = mount(CardLink, { props: { href: '/products/shop' }, slots: { default: () => 'Shop' } }).get('a');
    expect(link.attributes('href')).toBe('/products/shop');
  });

  it('renders a StatCard with a script URL as no control at all', () => {
    const wrapper = mount(StatCard, { props: { label: 'Failed', value: 2, href: Unsafe } });
    expect(wrapper.find('a').exists()).toBe(false);
    expect(wrapper.find('button').exists()).toBe(false);
    expect(wrapper.html()).not.toContain('javascript:');
  });

  it('keeps a StatCard with a script URL and a click listener a button', () => {
    const wrapper = mount(StatCard, { props: { label: 'Failed', value: 2, href: Unsafe, onClick: () => {} } });
    expect(wrapper.find('a').exists()).toBe(false);
    expect(wrapper.find('button').exists()).toBe(true);
  });
});
