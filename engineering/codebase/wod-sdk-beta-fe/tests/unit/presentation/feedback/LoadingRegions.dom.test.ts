import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { nextTick, type Component } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { InlineSpinner, LoadingOverlay, LoadingState, Spinner } from '@src/presentation/feedback';

/*
 * FE3-13: a loading surface is one live region that says "Loading" once. The spinner inside it is decorative, so the
 * region's own visible text (or one hidden fallback when the caller blanks it) is the only announcement.
 */

const wrappers: VueWrapper[] = [];
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'checkVisibility').mockReturnValue(true);
});
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

async function settle(): Promise<void> {
  for (let tick = 0; tick < 4; tick += 1) await nextTick();
}

async function render(component: Component, props: Record<string, unknown> = {}): Promise<HTMLElement[]> {
  wrappers.push(mount(component, { props, attachTo: document.body }));
  await settle();
  return [...document.body.querySelectorAll<HTMLElement>('[role=status]')];
}

const said = (text: string | null): number => (text?.match(/Loading/gu) ?? []).length;

const Surfaces: ReadonlyArray<readonly [string, Component, Record<string, unknown>]> = [
  ['LoadingState', LoadingState as Component, {}],
  ['a viewport LoadingOverlay', LoadingOverlay as Component, {}],
  ['an inline LoadingOverlay', LoadingOverlay as Component, { isInline: true }],
  ['InlineSpinner', InlineSpinner as Component, {}],
];

describe('loading surfaces', () => {
  it.each(Surfaces)('%s renders one status region and says Loading once', async (_name, component, props) => {
    const regions = await render(component, props);
    expect(regions).toHaveLength(1);
    expect(said(regions[0]!.textContent)).toBe(1);
    expect(said(document.body.textContent)).toBe(1);
  });

  it.each([
    ['LoadingState', LoadingState as Component, { title: '' }],
    ['a viewport LoadingOverlay', LoadingOverlay as Component, { label: '' }],
    ['an inline LoadingOverlay', LoadingOverlay as Component, { label: '', isInline: true }],
  ])('%s keeps one hidden Loading when the caller blanks the visible text', async (_name, component, props) => {
    const regions = await render(component, props);
    expect(regions).toHaveLength(1);
    expect(said(regions[0]!.textContent)).toBe(1);
    expect(regions[0]!.querySelector('.sr-only')?.textContent).toBe('Loading');
  });

  it('InlineSpinner names the region by its own text', async () => {
    wrappers.push(mount(InlineSpinner, { slots: { default: 'Saving' }, attachTo: document.body }));
    await settle();
    const regions = document.body.querySelectorAll('[role=status]');
    expect(regions).toHaveLength(1);
    expect(regions[0]!.textContent?.trim()).toBe('Saving');
  });

  it('a caller role still wins on the region', async () => {
    const regions = await render(LoadingState as Component, { role: 'alert' });
    expect(regions).toHaveLength(0);
    expect(document.body.querySelectorAll('[role=alert]')).toHaveLength(1);
  });
});

describe('Spinner', () => {
  it('a decorative Spinner renders no role and no hidden label', () => {
    const wrapper = mount(Spinner as Component, { props: { isDecorative: true, label: 'Working' } });
    wrappers.push(wrapper);
    expect(wrapper.attributes('role')).toBeUndefined();
    expect(wrapper.find('.sr-only').exists()).toBe(false);
    expect(wrapper.text()).toBe('');
  });

  it('a plain Spinner is still one status with its label', () => {
    const wrapper = mount(Spinner as Component, { props: { label: 'Working' } });
    wrappers.push(wrapper);
    expect(wrapper.attributes('role')).toBe('status');
    expect(wrapper.get('.sr-only').text()).toBe('Working');
  });
});
