import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, ref, shallowRef, type VNode } from 'vue';
import { page } from 'vitest/browser';
import {
  AnchorLayout,
  AppShell,
  AppShellAside,
  AppShellMain,
  AppShellSidebar,
  InputGroup,
  Navbar,
  useScrollEdges,
  type AnchorLayoutPosition,
  type ScrollEdgesHandle,
} from '@src/presentation/layout';
import '@src/index.css';

/* The computed result of the logical classes, which only a real engine resolves. */

let wrapper: VueWrapper | null = null;

beforeEach(async () => {
  await page.viewport(1400, 800);
});

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
});

function showRtl(render: () => VNode): void {
  wrapper = mount({ render: () => h('div', { dir: 'rtl' }, [render()]) }, { attachTo: document.body });
}

const get = (selector: string): HTMLElement => document.querySelector<HTMLElement>(selector)!;

describe('layouts in right-to-left', () => {
  it('rounds the outer ends of joined controls and shares the border between them', () => {
    showRtl(() => h(InputGroup, null, () => ['a', 'b'].map((id) => h('button', { id, type: 'button' }, id))));
    const first = getComputedStyle(get('#a'));
    const last = getComputedStyle(get('#b'));
    expect([first.borderTopRightRadius, first.borderTopLeftRadius]).toEqual([last.borderTopLeftRadius, '0px']);
    expect(first.borderTopRightRadius).not.toBe('0px');
    expect([last.marginRight, last.marginLeft]).toEqual(['-1px', '0px']);
  });

  it('pushes the end of a navbar to the left edge', () => {
    showRtl(() =>
      h(Navbar, { id: 'bar', containerClass: 'max-w-none px-0' }, { end: () => h('i', { id: 'end' }, 'Account') }),
    );
    expect(get('#end').getBoundingClientRect().left - get('#bar').getBoundingClientRect().left).toBeLessThan(1);
  });

  it('anchors an overlay by the reading direction, presets and raw insets alike', () => {
    const pin = (id: string, position: AnchorLayoutPosition) =>
      h(AnchorLayout, { position, inset: 4, asChild: false }, () =>
        h('i', { id, style: 'display: block; width: 10px; height: 10px' }),
      );
    showRtl(() =>
      h('div', { id: 'stage', style: 'position: relative; width: 200px; height: 100px' }, [
        pin('topEnd', 'top-end'),
        pin('topStart', 'top-start'),
        pin('bottomEnd', 'bottom-end'),
        pin('bottomStart', 'bottom-start'),
        pin('start', 'start'),
        pin('end', 'end'),
        pin('top', 'top'),
        pin('raw', { top: 0, start: 8 }),
      ]),
    );
    const stage = get('#stage').getBoundingClientRect();
    /** The distances of a pin from the left and the right edge of the stage. */
    const sides = (id: string): Array<number> => {
      const box = get(`#${id}`).getBoundingClientRect();
      return [Math.round(box.left - stage.left), Math.round(stage.right - box.right)];
    };
    const atLeft = [4, 186];
    const atRight = [186, 4];
    expect([sides('topEnd'), sides('bottomEnd'), sides('end')]).toEqual([atLeft, atLeft, atLeft]);
    expect([sides('topStart'), sides('bottomStart'), sides('start')]).toEqual([atRight, atRight, atRight]);
    expect(sides('top')).toEqual([95, 95]);
    expect(sides('raw')).toEqual([182, 8]);
  });

  it('draws the edges of the shell rails on the side of the main region', async () => {
    showRtl(() =>
      h(AppShell, { asideBreakpoint: 'lg' }, () => [
        h(AppShellSidebar, { id: 'rail' }, () => 'Links'),
        h(AppShellMain, null, () => h(AppShellAside, { id: 'aside' }, () => 'Notes')),
      ]),
    );
    await expect.poll(() => get('#rail') && get('#aside')).toBeTruthy();
    const rail = getComputedStyle(get('#rail'));
    const aside = getComputedStyle(get('#aside'));
    expect([rail.borderLeftWidth, rail.borderRightWidth]).toEqual(['1px', '0px']);
    expect([aside.borderLeftWidth, aside.borderRightWidth]).toEqual(['0px', '1px']);
  });
});

/** Mounts a 200px strip over 600px of content and returns its direction and the sides that have more. */
function showStrip(direction: 'ltr' | 'rtl') {
  const dir = ref(direction);
  const strip = shallowRef<HTMLElement | null>(null);
  let edges!: ScrollEdgesHandle;
  wrapper = mount(
    defineComponent({
      setup() {
        edges = useScrollEdges(strip);
        return () =>
          h('div', { dir: dir.value }, [
            h('div', { ref: strip, style: 'width: 200px; overflow-x: auto' }, [
              h('div', { style: 'width: 600px; height: 20px' }),
            ]),
          ]);
      },
    }),
    { attachTo: document.body },
  );
  return { dir, strip: () => strip.value!, sides: () => [edges.hasLeft.value, edges.hasRight.value] };
}

describe('the sides of a sideways scroller', () => {
  it('are the ones a right-to-left scroller shows', async () => {
    const { strip, sides } = showStrip('rtl');
    await expect.poll(sides).toEqual([true, false]);
    strip().scrollLeft = -200;
    await expect.poll(sides).toEqual([true, true]);
    strip().scrollLeft = -400;
    await expect.poll(sides).toEqual([false, true]);
  });

  it('follow a change of direction at run time', async () => {
    const { dir, sides } = showStrip('ltr');
    await expect.poll(sides).toEqual([false, true]);
    dir.value = 'rtl';
    await expect.poll(sides).toEqual([true, false]);
    dir.value = 'ltr';
    await expect.poll(sides).toEqual([false, true]);
  });
});
