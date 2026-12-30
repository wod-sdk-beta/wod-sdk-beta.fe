import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { h, type Component } from 'vue';
import { page } from 'vitest/browser';
import { Gap } from '@src/foundation/styles';
import {
  ClusterLayout,
  Grid,
  HStackLayout,
  InlineLayout,
  MasonryLayout,
  StackLayout,
  TwoColumnLayout,
  VStackLayout,
} from '@src/presentation/layout';
import { mountHost, unmountAfterEach } from '../../../support/ReadOnlyHarness';

/* The dom tests read the class of each gap step; this file reads the distance the class draws. */

unmountAfterEach();

beforeAll(() => page.viewport(800, 600));
afterAll(() => page.viewport(414, 896));

/** Mounts `layout` over two items and returns its root element. */
async function mountLayout(layout: Component, props: Record<string, unknown>): Promise<HTMLElement> {
  const items = () => [h('div', 'one'), h('div', 'two')];
  const host = await mountHost(() =>
    h('div', [h(layout, { 'data-layout': '', ...props }, { default: items, aside: () => 'Filters' })]),
  );
  return host.querySelector<HTMLElement>('[data-layout]')!;
}

describe('one gap scale', () => {
  it.each([
    ['StackLayout', StackLayout],
    ['HStackLayout', HStackLayout],
    ['VStackLayout', VStackLayout],
    ['Grid', Grid],
    ['InlineLayout', InlineLayout],
    ['ClusterLayout', ClusterLayout],
    ['TwoColumnLayout', TwoColumnLayout],
  ])('%s draws Gap.Step4 as 16px', async (_name, layout) => {
    const element = await mountLayout(layout as Component, { gap: Gap.Step4 });
    expect(getComputedStyle(element).columnGap).toBe('16px');
    expect(getComputedStyle(element).rowGap).toBe('16px');
  });

  it('MasonryLayout spaces its columns and its items by the same step, and keeps each item whole', async () => {
    const element = await mountLayout(MasonryLayout, { gap: Gap.Step4, columns: 2 });
    const item = getComputedStyle(element.firstElementChild!);

    expect(getComputedStyle(element).columnGap).toBe('16px');
    expect(item.marginBottom).toBe('16px');
    expect(item.breakInside).toBe('avoid');
  });

  it('TwoColumnLayout gives the aside the width asked for beside the main pane', async () => {
    const element = await mountLayout(TwoColumnLayout, { asideWidth: '20rem' });

    expect(element.firstElementChild!.getBoundingClientRect().width).toBe(320);
  });
});
