import { describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { TypewriterText } from '@src/presentation/display';
import { stubMotionPreference } from '../../../support/MotionPreference';

/* The typed part is `aria-hidden`; readers get every phrase at once. The delays are ten a letter unless given. */

const typed = (wrapper: VueWrapper): string => wrapper.get('[aria-hidden="true"]').text();

function mountTyping(props: Record<string, unknown>): VueWrapper {
  vi.useFakeTimers();
  return mount(TypewriterText, {
    props: {
      text: 'Hi',
      typeDelayMs: 10,
      deleteDelayMs: 10,
      pauseBetweenMs: 100,
      showCursor: false,
      ...props,
    } as never,
  });
}

/** Lets the timers of `ms` run, with a render between any two. */
async function advance(ms: number): Promise<void> {
  await nextTick();
  await vi.advanceTimersByTimeAsync(ms);
}

describe('TypewriterText', () => {
  it('draws the caret unless `showCursor` is off', () => {
    expect(mount(TypewriterText, { props: { text: 'Hi' } }).text()).toContain('│');
    expect(mount(TypewriterText, { props: { text: 'Hi', showCursor: false } }).text()).not.toContain('│');
  });

  it('types, holds, deletes and goes on to the next phrase', async () => {
    const wrapper = mountTyping({ text: ['Hi', 'Yo'] });
    const seen: Array<string> = [];
    for (let step = 0; step < 18; step += 1) {
      await advance(10);
      if (seen.at(-1) !== typed(wrapper)) seen.push(typed(wrapper));
    }
    expect(seen).toEqual(['H', 'Hi', 'H', '', 'Y', 'Yo']);
    expect(wrapper.get('.sr-only').text()).toBe('Hi Yo');
  });

  it('keeps the last phrase of a sequence that does not loop, with no timer left', async () => {
    const wrapper = mountTyping({ text: ['Hi', 'Yo'], canLoop: false });
    await advance(1000);
    expect(typed(wrapper)).toBe('Yo');
    expect(vi.getTimerCount()).toBe(0);
  });

  it('goes on typing when a re-render hands it an equal list, however often', async () => {
    const wrapper = mountTyping({ text: ['Hello', 'World'] });
    await advance(20);
    expect(typed(wrapper)).toBe('He');
    for (let render = 0; render < 6; render += 1) {
      await wrapper.setProps({ text: ['Hello', 'World'] });
      await advance(5);
    }
    expect(typed(wrapper)).toBe('Hello');
  });

  it('starts over with a changed list', async () => {
    const wrapper = mountTyping({ text: ['Hello', 'World'] });
    await advance(30);
    await wrapper.setProps({ text: ['Salom', 'World'] });
    expect(typed(wrapper)).toBe('');
    await advance(20);
    expect(typed(wrapper)).toBe('Sa');
  });

  it('never shows half of a character that takes two code units', async () => {
    const wrapper = mountTyping({ text: '👋 Hi' });
    await advance(10);
    expect(typed(wrapper)).toBe('👋');
    await advance(30);
    expect(typed(wrapper)).toBe('👋 Hi');
  });

  it('shows the phrase whole, stops and drops its button when reduced motion turns on', async () => {
    const preference = stubMotionPreference();
    const wrapper = mountTyping({ text: ['Hello', 'World'] });
    await advance(20);
    expect(typed(wrapper)).toBe('He');
    await preference.set(true);
    expect(typed(wrapper)).toBe('Hello');
    expect(wrapper.find('button').exists()).toBe(false);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('leaves no timer behind when it unmounts', async () => {
    const wrapper = mountTyping({ text: ['Hello', 'World'] });
    await advance(10);
    expect(vi.getTimerCount()).toBe(1);
    wrapper.unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
