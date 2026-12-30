import { describe, expect, it } from 'vitest';
import { mount } from '@vue/test-utils';
import { Alert, AlertSimple, Banner, BannerSimple } from '@src/presentation/feedback';

describe('alert and banner live-region role follows severity (FE3-12)', () => {
  it.each([
    ['danger', 'alert'],
    ['warning', 'status'],
    ['info', 'status'],
    ['success', 'status'],
    ['neutral', 'status'],
  ] as const)('%s is announced as %s', (severity, role) => {
    for (const component of [AlertSimple, BannerSimple, Alert, Banner]) {
      const wrapper = mount(component, { props: { severity }, slots: { default: 'Message' } });
      expect(wrapper.attributes('role'), `${component.name ?? 'component'} at ${severity}`).toBe(role);
      wrapper.unmount();
    }
  });

  it('keeps a caller-supplied role', () => {
    const wrapper = mount(AlertSimple, { props: { severity: 'danger' }, attrs: { role: 'status' } });
    expect(wrapper.attributes('role')).toBe('status');
  });
});
