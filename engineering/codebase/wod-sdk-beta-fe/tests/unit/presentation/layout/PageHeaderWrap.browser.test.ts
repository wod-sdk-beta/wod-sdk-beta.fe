import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import { PageHeader, PageHeaderActions } from '@src/presentation/layout';
import '@src/index.css';

let wrapper: VueWrapper | null = null;

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

const Labels = ['Export report', 'Duplicate page', 'Archive page', 'New deployment'];

describe('PageHeader actions', () => {
  it('wrap inside a narrow page, the header’s own and the ones a page contributes', async () => {
    const button = (label: string) => h('button', { type: 'button', class: 'h-9 px-4 whitespace-nowrap' }, label);
    wrapper = mount(
      () =>
        h('div', { style: 'width: 320px', 'data-page': '' }, [
          h(PageHeader, { title: 'Deployments' }, { actions: () => Labels.slice(0, 2).map(button) }),
          h(PageHeaderActions, null, () => Labels.slice(2).map(button)),
        ]),
      { attachTo: document.body },
    );
    await nextTick();
    await nextTick();
    const page = document.querySelector('[data-page]')!.getBoundingClientRect();
    const buttons = [...document.querySelectorAll('header button')].map((node) => node.getBoundingClientRect());
    expect(buttons).toHaveLength(4);
    for (const rect of buttons) expect(rect.right).toBeLessThanOrEqual(page.right);
    expect(new Set(buttons.map((rect) => rect.top)).size).toBeGreaterThan(1);
  });
});
