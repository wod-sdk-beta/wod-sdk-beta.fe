import { afterAll, describe, expect, it } from 'vitest';
import { h } from 'vue';
import { page } from 'vitest/browser';
import { TwoColumnLayout } from '@src/presentation/layout';
import { mountHost, unmountAfterEach, unmountNow } from '../../../support/ReadOnlyHarness';

/*
 * FE3-15 measured: `md:` is a viewport query, so the stacking only shows with a real viewport. At 320px the aside and
 * the main column each take the whole width, one above the other; from md they sit side by side and the aside keeps
 * its own width. The dom test reads the classes; this one reads the boxes.
 */

unmountAfterEach();

const Tolerance = 0.5;

afterAll(async () => {
  await page.viewport(414, 896);
});

async function mountLayout(props: Record<string, unknown> = {}): Promise<{
  layout: DOMRect;
  aside: DOMRect;
  main: DOMRect;
}> {
  const host = await mountHost(() =>
    h('div', { style: 'width: 100%' }, [
      h(
        TwoColumnLayout,
        { 'data-layout': '', ...props },
        {
          aside: () => h('span', { 'data-pane': 'aside' }, 'Filters'),
          default: () => h('span', { 'data-pane': 'main' }, 'Results'),
        },
      ),
    ]),
  );
  const layout = host.querySelector<HTMLElement>('[data-layout]')!;
  const [aside, main] = Array.from(layout.children) as HTMLElement[];
  return {
    layout: layout.getBoundingClientRect(),
    aside: aside!.getBoundingClientRect(),
    main: main!.getBoundingClientRect(),
  };
}

describe('TwoColumnLayout', () => {
  it('stacks at 320px: the aside, then the main column, each the full width', async () => {
    await page.viewport(320, 640);
    const { layout, aside, main } = await mountLayout();

    expect(layout.width).toBeGreaterThan(0);
    expect(layout.width).toBeLessThanOrEqual(320);
    expect(aside.width).toBeCloseTo(layout.width, 0);
    expect(main.width).toBeCloseTo(layout.width, 0);
    expect(aside.left).toBeCloseTo(main.left, 0);
    expect(main.top).toBeGreaterThanOrEqual(aside.bottom - Tolerance);
  });

  it('sits side by side from md: the aside keeps its w-64, the main column takes the rest', async () => {
    await page.viewport(1024, 768);
    const { layout, aside, main } = await mountLayout();

    expect(aside.width).toBeCloseTo(256, 0);
    expect(main.left).toBeGreaterThanOrEqual(aside.right - Tolerance);
    expect(main.top).toBeCloseTo(aside.top, 0);
    expect(main.right).toBeLessThanOrEqual(layout.right + Tolerance);
    expect(main.width).toBeGreaterThan(layout.width / 2);
  });

  it('takes its breakpoint: still stacked at 1024px with breakpoint xl, side by side at 1280px', async () => {
    await page.viewport(1024, 768);
    const stacked = await mountLayout({ breakpoint: 'xl' });
    expect(stacked.main.top).toBeGreaterThanOrEqual(stacked.aside.bottom - Tolerance);
    expect(stacked.aside.width).toBeCloseTo(stacked.layout.width, 0);

    unmountNow();
    await page.viewport(1280, 768);
    const row = await mountLayout({ breakpoint: 'xl' });
    expect(row.main.top).toBeCloseTo(row.aside.top, 0);
    expect(row.aside.width).toBeCloseTo(256, 0);
  });
});
