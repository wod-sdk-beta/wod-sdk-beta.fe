import { afterEach, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, nextTick, shallowRef } from 'vue';
import { AppErrorFactory } from '@src/foundation/results';
import { FailureAlert } from '@src/presentation/feedback';
import '@src/index.css';

/* A retry leaves the failure on screen, so the next one, worded the same, must still change the live region. */

let wrapper: VueWrapper | null = null;

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

it('adds the words of a new failure into the same live region, at the same size and with focus left alone', async () => {
  const failure = shallowRef(AppErrorFactory.unavailable());
  wrapper = mount(
    { render: () => [h('button', 'Retry'), h(FailureAlert, { failure: failure.value })] },
    { attachTo: document.body },
  );
  const button = document.querySelector('button')!;
  button.focus();
  const alert = document.querySelector<HTMLElement>('[role="alert"]')!;
  const height = alert.getBoundingClientRect().height;
  const added: Array<string> = [];
  const observer = new MutationObserver((records) => {
    for (const record of records) for (const node of record.addedNodes) added.push(node.textContent ?? '');
  });
  observer.observe(alert, { childList: true, subtree: true });

  failure.value = AppErrorFactory.unavailable();
  await nextTick();
  observer.disconnect();

  expect(added.filter(Boolean)).toEqual([failure.value.message]);
  expect(document.querySelector('[role="alert"]')).toBe(alert);
  expect(alert.textContent).toBe(failure.value.message);
  expect(alert.getBoundingClientRect().height).toBe(height);
  expect(document.activeElement).toBe(button);
});
