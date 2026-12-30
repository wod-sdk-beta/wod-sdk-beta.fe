import { describe, expect, it } from 'vitest';
import { h } from 'vue';
import { mount } from '@vue/test-utils';
import {
  FeatureCard,
  PricingCard,
  Timeline,
  TimelineDescription,
  TimelineItem,
  TimelineTitle,
} from '@src/presentation/display';

describe('Timeline', () => {
  const row = (slots: Record<string, () => unknown> = {}) =>
    h(TimelineItem, null, { default: () => 'Ada pushed', ...slots });

  it('draws a marker and a connector for each row, and leaves the last line to CSS', () => {
    const wrapper = mount(Timeline, { slots: { default: () => [row(), row()] } });
    expect(wrapper.findAll('li')).toHaveLength(2);
    expect(wrapper.findAll('[data-timeline-connector]')).toHaveLength(2);
    expect(wrapper.attributes('role')).toBe('list');
  });

  it('keeps a title and description as they are', () => {
    const wrapper = mount(Timeline, {
      slots: {
        default: () =>
          h(TimelineItem, null, () => [h(TimelineTitle, () => 'Deployed'), h(TimelineDescription, () => 'v2')]),
      },
    });
    expect(wrapper.get('li > div:last-child > h4').text()).toBe('Deployed');
    expect(wrapper.get('li > div:last-child > p').text()).toBe('v2');
  });

  it('draws an activity row: avatar in place of the marker, then time, preview and actions', () => {
    const wrapper = mount(Timeline, {
      props: { isCompact: true },
      slots: {
        default: () =>
          row({
            avatar: () => h('img', { alt: 'Ada' }),
            timestamp: () => '2h ago',
            preview: () => 'main.ts',
            actions: () => h('button', 'Reply'),
          }),
      },
    });
    const item = wrapper.get('li');
    expect(item.find('img[alt="Ada"]').exists()).toBe(true);
    expect(item.find('.rounded-full.border-2').exists()).toBe(false);
    expect(item.get('.leading-relaxed').text()).toBe('Ada pushed2h ago');
    expect(item.get('[data-timeline-preview]').text()).toBe('main.ts');
    expect(item.get('[data-timeline-actions] button').text()).toBe('Reply');
    expect(wrapper.attributes('data-compact')).toBe('');
  });

  it('colors a marker by `tone`, neutral without it', () => {
    const toned = () => h(TimelineItem, { tone: 'danger' }, () => 'Failed');
    const wrapper = mount(Timeline, { slots: { default: () => [toned(), row()] } });
    expect(wrapper.findAll('li').map((item) => item.attributes('data-tone'))).toEqual(['danger', 'neutral']);
    expect(wrapper.get('li span[aria-hidden]').classes()).toContain('bg-destructive');
  });

  it('draws neither a preview nor an actions box without their slots', () => {
    const wrapper = mount(Timeline, { slots: { default: () => row() } });
    expect(wrapper.find('[data-timeline-preview], [data-timeline-actions]').exists()).toBe(false);
    expect(wrapper.attributes('data-compact')).toBeUndefined();
  });
});

describe('FeatureCard', () => {
  const Glyph = () => h('svg', { 'data-glyph': '' });

  it('numbers a step, and only then', () => {
    const step = mount(FeatureCard, { props: { step: 2, title: 'Install' } });
    const plain = mount(FeatureCard, { props: { title: 'Install' } });
    expect(step.get('[data-step]').text()).toBe('2');
    expect(step.classes()).toContain('overflow-hidden');
    expect(plain.find('[data-step]').exists()).toBe(false);
    expect(plain.classes()).not.toContain('overflow-hidden');
  });

  it('draws the icon prop in the badge, which the slot wins over', () => {
    const prop = mount(FeatureCard, { props: { title: 'Fast', icon: Glyph } });
    const slot = mount(FeatureCard, { props: { title: 'Fast', icon: Glyph }, slots: { icon: () => h('i', 'A') } });
    expect(prop.find('[data-glyph]').exists()).toBe(true);
    expect(slot.find('[data-glyph]').exists()).toBe(false);
    expect(slot.find('i').exists()).toBe(true);
  });

  it('takes its body from the description, else from the default slot', () => {
    const described = mount(FeatureCard, {
      props: { title: 'Fast', description: 'Ms' },
      slots: { default: () => 'x' },
    });
    const slotted = mount(FeatureCard, { props: { title: 'Fast' }, slots: { default: () => 'Slotted' } });
    expect(described.text()).toBe('FastMs');
    expect(slotted.text()).toBe('FastSlotted');
  });
});

describe('PricingCard', () => {
  const tier = { title: 'Pro', price: '$9', features: ['Sync', 'Seats'] };

  it('takes its title and description from the props, each open to its slot', () => {
    const plain = mount(PricingCard, { props: { ...tier, description: 'For teams' } });
    expect(plain.get('h3').text()).toBe('Pro');
    expect(plain.get('p').text()).toBe('For teams');
    const slotted = mount(PricingCard, { props: tier, slots: { title: 'Team', description: 'Ten seats' } });
    expect(slotted.get('h3').text()).toBe('Team');
    expect(slotted.get('p').text()).toBe('Ten seats');
  });

  it('badges a featured tier only', () => {
    expect(mount(PricingCard, { props: { ...tier, isFeatured: true } }).text()).toContain('Most popular');
    expect(mount(PricingCard, { props: tier }).text()).not.toContain('Most popular');
  });

  it('lists the features, each row open to the slot and two alike allowed', () => {
    const wrapper = mount(PricingCard, {
      props: { ...tier, features: ['Sync', 'Seats', 'Seats'] },
      slots: { feature: ({ feature }: { feature: string | number }) => `+ ${feature}` },
    });
    expect(wrapper.findAll('[role=list] > li').map((item) => item.text())).toEqual(['+ Sync', '+ Seats', '+ Seats']);
  });
});
