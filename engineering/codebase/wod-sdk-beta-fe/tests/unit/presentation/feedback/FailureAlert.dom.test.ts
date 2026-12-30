import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import { ApiFailureCode, ApiFailureFactory } from '@src/foundation/http';
import { AppErrorFactory } from '@src/foundation/results';
import { FailureAlert } from '@src/presentation/feedback';

/** A refused request, with the problem text the API wrote for it. */
const refused = ApiFailureFactory.create(
  ApiFailureCode.Http,
  { status: 409, headers: new Headers() },
  { title: 'Failed', detail: 'That name is taken.' },
);

/** The text node that holds the words a screen reader hears. */
function words(alert: Element): Node {
  const walker = document.createTreeWalker(alert, NodeFilter.SHOW_TEXT);
  for (let node = walker.nextNode(); node; node = walker.nextNode()) if (node.textContent) return node;
  throw new Error('The alert has no words.');
}

describe('FailureAlert', () => {
  it('shows the API problem text as an alert', () => {
    const alert = mount(FailureAlert, { props: { failure: refused } }).get('[role="alert"]');
    expect(alert.text()).toBe('That name is taken.');
  });

  it('falls back to the safe message of a failure with no problem text', () => {
    const failure = AppErrorFactory.unavailable();
    const wrapper = mount(FailureAlert, { props: { failure } });
    expect(wrapper.get('[role="alert"]').text()).toBe(failure.message);
  });

  it('renders nothing without a failure, or for a cancelled call', () => {
    for (const failure of [undefined, null, AppErrorFactory.cancelled()]) {
      const wrapper = mount(FailureAlert, { props: { failure } });
      expect(wrapper.find('[role="alert"]').exists()).toBe(false);
      expect(wrapper.text()).toBe('');
    }
  });

  it('follows the failure as it comes and goes', async () => {
    const wrapper = mount(FailureAlert, { props: { failure: null } });
    await wrapper.setProps({ failure: refused });
    expect(wrapper.get('[role="alert"]').text()).toBe('That name is taken.');
    await wrapper.setProps({ failure: null });
    expect(wrapper.find('[role="alert"]').exists()).toBe(false);
  });

  it('replaces the words for a new failure that reads the same, in the same alert, without moving focus', async () => {
    const button = document.body.appendChild(document.createElement('button'));
    const wrapper = mount(FailureAlert, { props: { failure: AppErrorFactory.unavailable() }, attachTo: document.body });
    button.focus();
    const alert = wrapper.get('[role="alert"]').element;
    const first = words(alert);

    await wrapper.setProps({ failure: AppErrorFactory.unavailable() });

    expect(wrapper.get('[role="alert"]').element).toBe(alert);
    expect(words(alert)).not.toBe(first);
    expect(words(alert).textContent).toBe(first.textContent);
    expect(document.activeElement).toBe(button);
  });

  it('keeps the words of one failure through a re-render, so they are read once', async () => {
    const failure = AppErrorFactory.unavailable();
    const wrapper = mount(FailureAlert, { props: { failure } });
    const alert = wrapper.get('[role="alert"]').element;
    const first = words(alert);

    await wrapper.setProps({ failure, class: 'mt-6' } as never);

    expect(wrapper.get('[role="alert"]').classes()).toContain('mt-6');
    expect(words(alert)).toBe(first);
  });

  it('gives the alert its caller class and attributes', () => {
    const wrapper = mount(FailureAlert, {
      props: { failure: refused },
      attrs: { class: 'mt-6', 'data-step-failure': '' },
    });
    const alert = wrapper.get('[role="alert"]');
    expect(alert.classes()).toContain('mt-6');
    expect(alert.attributes('data-step-failure')).toBe('');
  });
});
