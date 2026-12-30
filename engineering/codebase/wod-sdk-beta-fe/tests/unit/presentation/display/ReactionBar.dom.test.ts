import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { ReactionBar, type Reaction } from '@src/presentation/display';

const reactions: ReadonlyArray<Reaction> = [
  { key: 'heart', emoji: '❤', count: 3, isReactedByMe: true, users: ['Ada', 'Bo'] },
  { key: 'up', emoji: '👍', count: 1 },
  { key: 'eyes', emoji: '👀', count: 0 },
];

describe('ReactionBar', () => {
  it('states the viewer’s own reaction as a pressed toggle, and reports the pill used', async () => {
    const wrapper = mount(ReactionBar, { props: { reactions } });
    const pills = wrapper.findAll('button');
    expect(pills.map((pill) => pill.attributes('aria-pressed'))).toEqual(['true', 'false']);
    expect(pills[0]!.attributes('title')).toBe('Ada, Bo');
    await pills[1]!.trigger('click');
    expect(wrapper.emitted('react')).toEqual([['up']]);
  });

  it('shows an unused pill only on demand, and drops the counts when compact', () => {
    const all = mount(ReactionBar, { props: { reactions, showEmpty: true } });
    expect(all.findAll('button').map((pill) => pill.text())).toEqual(['❤3', '👍1', '👀0']);
    const compact = mount(ReactionBar, { props: { reactions, isCompact: true } });
    expect(compact.findAll('button').map((pill) => pill.text())).toEqual(['❤', '👍']);
  });
});
