import { mount } from '@vue/test-utils';
import { describe, expect, it, vi } from 'vitest';
import { defineComponent, h } from 'vue';
import {
  OnboardingChecklistCard,
  OnboardingChecklistCardTask,
  useOnboardingChecklist,
} from '@src/presentation/display';
import { settle } from '../../../support/Async';

const Closer = defineComponent({
  setup() {
    const checklist = useOnboardingChecklist();
    return () => h('button', { type: 'button', class: 'closer', onClick: () => checklist.setOpen(false) }, 'Close');
  },
});

function mountCard(props: Record<string, unknown> = {}, isSecondDone = false) {
  return mount(OnboardingChecklistCard, {
    props,
    slots: {
      default: () => [
        h(OnboardingChecklistCardTask, { label: 'One', isDone: true }),
        h(OnboardingChecklistCardTask, { label: 'Two', isDone: isSecondDone }),
        h(Closer),
      ],
    },
    attachTo: document.body,
  });
}

describe('OnboardingChecklistCard', () => {
  it('points its toggle at the list and keeps a collapsed list mounted but inert', async () => {
    const wrapper = mountCard();
    await settle();
    const toggle = wrapper.get('button[aria-expanded]');
    const pane = document.getElementById(toggle.attributes('aria-controls') ?? '');
    expect(pane?.querySelector('ul')).not.toBeNull();
    await toggle.trigger('click');
    await settle();
    expect(toggle.attributes('aria-expanded')).toBe('false');
    expect(pane?.hasAttribute('inert')).toBe(true);
    expect(pane?.querySelectorAll('li')).toHaveLength(2);
    expect(wrapper.text()).toContain('1 of 2 tasks complete');
  });

  it('lets a row close the list through useOnboardingChecklist', async () => {
    const wrapper = mountCard();
    await settle();
    await wrapper.get('.closer').trigger('click');
    await settle();
    expect(wrapper.get('button[aria-expanded]').attributes('aria-expanded')).toBe('false');
  });

  it('says which tasks are done', async () => {
    const wrapper = mountCard();
    expect(wrapper.findAll('li').map((task) => task.text().includes('Completed'))).toEqual([true, false]);
  });

  it('draws the `actions` slot of a task until it is done', async () => {
    const task = mount(OnboardingChecklistCardTask, {
      props: { label: 'Install' },
      slots: { actions: () => h('button', { type: 'button' }, 'Open') },
    });
    expect(task.get('button').text()).toBe('Open');
    await task.setProps({ isDone: true });
    expect(task.find('button').exists()).toBe(false);
  });

  it('dismisses itself after the delay once every task is done', async () => {
    vi.useFakeTimers();
    const wrapper = mountCard({ canDismissOnComplete: true, dismissDelayMs: 50 }, true);
    await vi.advanceTimersByTimeAsync(60);
    expect(wrapper.emitted('close')).toHaveLength(1);
    expect(wrapper.find('ul').exists()).toBe(false);
  });
});
