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
