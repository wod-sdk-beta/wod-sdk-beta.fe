import { describe, expect, it } from 'vitest';
import type { Component } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { Gap, GapClass } from '@src/foundation/styles';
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

/* One `Gap` scale: every layout primitive takes every step of it. `LayoutGap.browser.test.ts` measures the pixels. */

const primitives: ReadonlyArray<readonly [name: string, component: Component, fallback: Gap]> = [
  ['StackLayout', StackLayout, Gap.Step4],
  ['HStackLayout', HStackLayout, Gap.Step4],
  ['VStackLayout', VStackLayout, Gap.Step4],
  ['Grid', Grid, Gap.Step4],
  ['InlineLayout', InlineLayout, Gap.Step2],
  ['ClusterLayout', ClusterLayout, Gap.Step4],
  ['TwoColumnLayout', TwoColumnLayout, Gap.Step6],
];

function render(component: Component, props: Record<string, unknown> = {}): VueWrapper {
  return mount(component, { props, slots: { default: () => 'x', aside: () => 'a' } }) as VueWrapper;
}

describe('the gap scale of the layout primitives', () => {
  it.each(primitives)('%s takes every step', (_name, component) => {
    for (const gap of Object.values(Gap)) {
      expect(render(component, { gap }).classes(), `step ${gap}`).toContain(GapClass[gap]);
    }
  });

  it.each(primitives)('%s keeps its own default step', (_name, component, fallback) => {
    expect(render(component).classes()).toContain(GapClass[fallback]);
  });

  it('MasonryLayout spaces the columns and the items by the step, as a length', () => {
    const length = 'calc(var(--spacing, 0.25rem) * 2)';
    const style = (render(MasonryLayout, { gap: Gap.Step2 }).element as HTMLElement).style;
    expect(style.getPropertyValue('column-gap')).toBe(length);
    expect(style.getPropertyValue('--masonry-gap')).toBe(length);

    const fallback = (render(MasonryLayout).element as HTMLElement).style;
    expect(fallback.getPropertyValue('--masonry-gap')).toBe('calc(var(--spacing, 0.25rem) * 4)');
  });
});
