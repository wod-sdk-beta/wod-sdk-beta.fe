import { afterEach, describe, expect, it, vi } from 'vitest';
import { nextTick } from 'vue';
import { flushPromises, mount } from '@vue/test-utils';
import { ReportButton } from '@src/presentation/actions';
import { toReference } from '@src/presentation/actions/reportButton/ReportButton.vue';
import { ToastHost, toastHost } from '@src/presentation/feedback/toastHost';
import FeedbackToastHost from '@src/presentation/feedback/feedbackToastHost/FeedbackToastHost.vue';
import { createFeedbackBus, feedbackQueryErrors } from '@src/feedback';
import { ApiFailureFactory, type ApiFailure } from '@src/foundation/http';
import { createReporter, memoryReportSink, ReportDeliveryError, type ReportSend } from '@src/reporting';
import { deferred } from '../../../support/Async';

/* The toast store is global, so a toast left open would reach the next case. */
afterEach(() => {
  toastHost.dismissAll();
});

const Receipt = { id: '0190a3b4-5c6d-7e8f-9a0b-1c2d3e4f5a6b' } as const;

const button = (send: ReportSend) => mount(ReportButton, { props: { send }, attachTo: document.body });

describe('ReportButton', () => {
  it('walks Report → Sending… → Reported with the reference, sending once', async () => {
    const pending = deferred<typeof Receipt>();
    const send = vi.fn<ReportSend>(() => pending.promise);
    const wrapper = button(send);
    const control = wrapper.get('button');
    expect(control.text()).toContain('Report');

    await control.trigger('click');
    expect(wrapper.attributes('data-state')).toBe('sending');
    expect(control.text()).toContain('Sending…');
    expect(control.attributes('aria-disabled')).toBe('true');
    expect(document.activeElement).toBe(control.element);
    await control.trigger('click');

    pending.resolve(Receipt);
    await flushPromises();
    expect(wrapper.attributes('data-state')).toBe('sent');
    expect(control.text()).toContain('Reported');
    expect(control.attributes('aria-disabled')).toBe('true');
    expect(wrapper.get('[role="status"]').text()).toBe('Report sent. Ref 3E4F5A6B');
    await control.trigger('click');
    expect(send).toHaveBeenCalledOnce();
    expect(wrapper.emitted('sent')).toEqual([[Receipt]]);
  });

  it('offers a retry when delivery fails, and sends again', async () => {
    const send = vi
      .fn<ReportSend>()
      .mockRejectedValueOnce(new ReportDeliveryError(0))
      .mockResolvedValue({ id: 'FB-12' });
    const wrapper = button(send);

    await wrapper.get('button').trigger('click');
    await flushPromises();
    expect(wrapper.attributes('data-state')).toBe('failed');
    expect(wrapper.get('button').text()).toContain('Retry');
    expect(wrapper.get('[role="status"]').text()).toBe("Couldn't send");
    expect(wrapper.emitted('error')).toEqual([[expect.any(ReportDeliveryError)]]);
    await wrapper.setProps({ failedLabel: 'Not sent' });
    expect(wrapper.get('[role="status"]').text()).toBe('Not sent');

    await wrapper.get('button').trigger('click');
    await flushPromises();
    expect(send).toHaveBeenCalledTimes(2);
    expect(wrapper.get('[role="status"]').text()).toContain('Ref FB-12');
  });

  it('resets for a new incident and ignores the old one settling late', async () => {
    const first = deferred<typeof Receipt>();
    const wrapper = button(() => first.promise);
    await wrapper.get('button').trigger('click');
    await wrapper.setProps({ send: () => Promise.resolve({ id: 'FB-2' }) });
    expect(wrapper.attributes('data-state')).toBe('idle');
    first.resolve(Receipt);
    await flushPromises();
    expect(wrapper.attributes('data-state')).toBe('idle');
  });

  it('merges a caller class over its own and passes the other attributes to its root', () => {
    const wrapper = mount(ReportButton, {
      props: { send: () => Promise.resolve(Receipt) },
      attrs: { class: 'gap-4', 'data-testid': 'report' },
    });
    expect(wrapper.classes()).toContain('gap-4');
    expect(wrapper.classes()).not.toContain('gap-2');
    expect(wrapper.attributes('data-testid')).toBe('report');
  });

  it('shortens a GUID reference to its random tail and keeps any other id', () => {
    expect(toReference(Receipt.id)).toBe('3E4F5A6B');
    expect(toReference('FB-12')).toBe('FB-12');
  });
});

describe('one-click reports on toasts', () => {
  it('puts a Report button on a toast that carries a send', async () => {
    mount(ToastHost, { attachTo: document.body });
    const send = vi.fn<ReportSend>(async () => Receipt);
    toastHost.toast({ title: 'Deploy failed', severity: 'danger', report: send });
    await nextTick();
    await nextTick();

    const report = document.querySelector<HTMLElement>('[data-report-ignore] button')!;
    report.click();
    await flushPromises();
    expect(send).toHaveBeenCalledOnce();
    expect(document.querySelector('[role="status"]:not([aria-live])')?.textContent).toContain('3E4F5A6B');
  });

  it('carries a failed query all the way from the bridge to a delivered report', async () => {
    const bus = createFeedbackBus();
    const sink = memoryReportSink();
    const reporter = createReporter({ app: { name: 'wheelhouse' }, sink });
    mount(FeedbackToastHost, { props: { bus }, attachTo: document.body });
    const onError = feedbackQueryErrors(bus, { reporter });

    const failure: ApiFailure = {
      ...ApiFailureFactory.create('http', { status: 500, headers: new Headers() }, { traceId: 'abc' }),
      request: { method: 'GET', url: '/api/servers' },
    };
    onError(failure);
    onError(ApiFailureFactory.create('validation'));
    await nextTick();
    await nextTick();

    const reports = document.querySelectorAll<HTMLElement>('[data-report-ignore] button');
    expect(reports).toHaveLength(1);
    reports[0]!.click();
    await flushPromises();
    expect(sink.reports).toHaveLength(1);
    expect(sink.reports[0]).toMatchObject({
      app: { name: 'wheelhouse' },
      error: { status: 500, traceId: 'abc' },
      request: { method: 'GET', url: '/api/servers', status: 500 },
    });
  });
});
