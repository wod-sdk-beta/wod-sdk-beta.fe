import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { h, nextTick, shallowRef } from 'vue';
import { SectionHeading } from '@src/presentation/display/sectionHeading';

describe('SectionHeading', () => {
  it('renders the title at its level with the description and actions beside it', () => {
    const wrapper = mount(SectionHeading, {
      props: { title: 'Members', description: 'Who can sign in', level: 3 },
      slots: { actions: () => h('button', { type: 'button' }, 'Invite') },
    });
    expect(wrapper.get('h3').text()).toBe('Members');
    expect(wrapper.text()).toContain('Who can sign in');
    expect(wrapper.get('button').text()).toBe('Invite');
  });

  it('lets the slots replace the title and the description', () => {
    const wrapper = mount(SectionHeading, {
      props: { title: 'Members', description: 'Who can sign in' },
      slots: { title: () => h('em', 'People'), description: () => h('em', 'All of them') },
    });
    expect(wrapper.get('h2 em').text()).toBe('People');
    expect(wrapper.text()).not.toContain('Who can sign in');
    expect(wrapper.text()).toContain('All of them');
  });

  it('draws the border under the header unless hasBorder is false', () => {
    const border = (hasBorder?: boolean) =>
      mount(SectionHeading, { props: { title: 'Members', hasBorder } })
        .get('header')
        .classes('border-b');
    expect(border()).toBe(true);
    expect(border(false)).toBe(false);
  });

  it('shows a description slot that arrives after the mount, and drops it again', async () => {
    const hasDescription = shallowRef(false);
    const wrapper = mount(() =>
      h(
        SectionHeading,
        { title: 'Members' },
        hasDescription.value ? { description: () => 'Who can sign in' } : undefined,
      ),
    );
    expect(wrapper.text()).toBe('Members');
    hasDescription.value = true;
    await nextTick();
    expect(wrapper.text()).toContain('Who can sign in');
    hasDescription.value = false;
    await nextTick();
    expect(wrapper.text()).toBe('Members');
  });
});
