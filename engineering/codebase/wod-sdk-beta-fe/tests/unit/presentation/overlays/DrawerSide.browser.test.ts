import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import { page } from 'vitest/browser';
import { AppShell, AppShellMain, AppShellSidebar } from '@src/presentation/layout';
import { Drawer, DrawerContent, DrawerTitle, type DrawerSide } from '@src/presentation/overlays';
import '@src/index.css';

/* The edge a side drawer sits at and slides to, in both text directions. */

const Window = { width: 1000, height: 800 } as const;

let wrapper: VueWrapper | null = null;

beforeAll(async () => {
  await page.viewport(Window.width, Window.height);
});

afterAll(async () => {
  await page.viewport(414, 896);
});

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.documentElement.removeAttribute('dir');
  document.body.innerHTML = '';
});

const panel = (): HTMLElement | null => document.querySelector<HTMLElement>('[role=dialog]');

/** The panel at rest: its entry motion is jumped to the end. */
async function settle(): Promise<HTMLElement> {
  await expect.poll(() => panel()?.getAttribute('data-state')).toBe('open');
  await expect
    .poll(() => {
      for (const animation of panel()!.getAnimations()) animation.finish();
      return panel()!.getAnimations().length;
    })
    .toBe(0);
  return panel()!;
}

function openDrawer(side?: DrawerSide): void {
  wrapper = mount(Drawer, {
    props: { open: true, ...(side ? { side } : {}) },
    slots: { default: () => h(DrawerContent, { size: 'sm' }, () => h(DrawerTitle, null, () => 'Filters')) },
    attachTo: document.body,
  });
}

/** The window edge the element touches. */
function edgeOf(element: Element): string {
  const { left, right } = element.getBoundingClientRect();
  return Math.round(left) === 0 ? 'left' : Math.round(right) === Window.width ? 'right' : `${left}..${right}`;
}

describe.each([
  { dir: 'ltr', side: 'start', edge: 'left' },
  { dir: 'ltr', side: 'end', edge: 'right' },
  { dir: 'rtl', side: 'start', edge: 'right' },
  { dir: 'rtl', side: 'end', edge: 'left' },
] as const)('side="$side" in $dir', ({ dir, side, edge }) => {
  it(`opens at the ${edge} edge and leaves over it`, async () => {
    document.documentElement.dir = dir;
    openDrawer(side);
    const element = await settle();
    expect(edgeOf(element)).toBe(edge);
    expect(element.dataset.side).toBe(side);
    // The one border it draws faces the page.
    const { borderLeftWidth, borderRightWidth } = getComputedStyle(element);
    expect([borderLeftWidth, borderRightWidth]).toEqual(edge === 'left' ? ['0px', '1px'] : ['1px', '0px']);

    const { left: rest, width } = element.getBoundingClientRect();
    await wrapper!.setProps({ open: false });
    await expect.poll(() => element.getAnimations().length).toBeGreaterThan(0);
    for (const animation of element.getAnimations()) {
      animation.pause();
      animation.currentTime = Number(animation.effect!.getComputedTiming().endTime) - 0.01;
    }
    const travel = element.getBoundingClientRect().left - rest;
    expect(Math.round(travel)).toBe(Math.round(edge === 'left' ? -width : width));
  });
});

it('opens at the end edge by default', async () => {
  openDrawer();
  expect(edgeOf(await settle())).toBe('right');
});

it.each([
  ['ltr', 'left'],
  ['rtl', 'right'],
])('opens the navigation of a %s shell at the %s edge, where its rail sits', async (dir, edge) => {
  document.documentElement.dir = dir;
  wrapper = mount(
    {
      render: () =>
        h(AppShell, { isSidebarCollapsed: true, defaultSidebarOpen: true }, () => [
          h(AppShellSidebar, null, () => 'Links'),
          h(AppShellMain, null, () => 'Page'),
        ]),
    },
    { attachTo: document.body },
  );
  await nextTick();
  expect(edgeOf(await settle())).toBe(edge);
});
