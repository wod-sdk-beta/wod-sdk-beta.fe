import { afterEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, nextTick, type VNodeChild } from 'vue';
import {
  Carousel,
  CarouselNext,
  CarouselPrev,
  CarouselSlides,
  CarouselViewport,
  GradientText,
  GradientTextDirection,
  MarqueeGroup,
  MarqueeGroupDirection,
  ScrollRevealGroup,
} from '@src/presentation/display';
import '@src/index.css';

/* What only a layout engine can tell: which slide is on screen, and what a marquee leaves blank or clips away. */

let wrapper: VueWrapper | null = null;
afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
});

const Directions = ['ltr', 'rtl'] as const;

/** Mounts content in a 300 px box that reads in the given direction. */
function mountIn(dir: (typeof Directions)[number], content: () => VNodeChild): void {
  wrapper = mount(
    { render: () => h('div', { dir, style: { width: '300px', margin: '40px' } }, [content()]) },
    { attachTo: document.body },
  );
}

const find = (selector: string): HTMLElement => document.querySelector<HTMLElement>(selector)!;
const boxOf = (selector: string): DOMRect => find(selector).getBoundingClientRect();

/** Puts every running animation or transition under a node at a fraction of its length. */
function moveTo(node: Element, fraction: number): void {
  for (const animation of node.getAnimations({ subtree: true })) {
    animation.pause();
    animation.currentTime = Number(animation.effect!.getTiming().duration) * fraction;
  }
}

describe.each(Directions)('Carousel in a %s page', (dir) => {
  it('brings the next slide on screen, with its arrow at the end edge', async () => {
    mountIn(dir, () =>
      h(Carousel, () => [
        h(CarouselViewport, () =>
          h(CarouselSlides, () => [1, 2, 3].map((n) => h('p', { key: n, 'data-slide': n, style: 'height: 80px' }, n))),
        ),
        h(CarouselPrev),
        h(CarouselNext),
      ]),
    );
    await nextTick();
    const frame = boxOf('[aria-roledescription="carousel"]');
    const [previous, next] = [boxOf('[aria-label="Previous slide"]'), boxOf('[aria-label="Next slide"]')];
    expect(Math.sign(next.left - previous.left)).toBe(dir === 'ltr' ? 1 : -1);

    find('[aria-label="Next slide"]').click();
    await nextTick();
    moveTo(find('[aria-live]'), 1);
    expect(boxOf('[data-slide="2"]').left).toBeCloseTo(frame.left, 0);
  });
});

describe('GradientText', () => {
  it.each(Object.entries(GradientTextDirection))('pans the colours of a sweep to %s', async (_name, direction) => {
    mountIn('ltr', () => h(GradientText, { isAnimated: true, direction, id: 'text' }, () => 'Gradient'));
    const text = find('#text');
    /** How far the painted image has moved along its own sweep, in boxes. */
    const offsetAt = (fraction: number): number => {
      moveTo(text, fraction);
      const style = getComputedStyle(text);
      const [width, height] = style.backgroundSize.split(' ').map((part) => Number.parseFloat(part) / 100);
      const [x, y] = style.backgroundPosition.split(' ').map((part) => Number.parseFloat(part) / 100);
      const angle = (Number(/(\d+)deg/.exec(style.backgroundImage)?.[1] ?? 180) * Math.PI) / 180;
      return (1 - width!) * x! * Math.sin(angle) - (1 - height!) * y! * Math.cos(angle);
    };
    expect(Math.abs(offsetAt(0.5) - offsetAt(0))).toBeGreaterThan(0.5);
  });
});

describe('ScrollRevealGroup', () => {
  it.each([
    ['at its first line, where a tenth of it is more than the screen holds', 30_000, 60, '1'],
    ['not yet, with less than a tenth of it on screen', 1000, 60, '0'],
    ['with a tenth of it on screen', 1000, 200, '1'],
  ])('reveals %s', async (_when, height, scroll, opacity) => {
    const root = document.scrollingElement!;
    wrapper = mount(
      {
        render: () => [
          h('div', { style: { height: `${root.clientHeight}px` } }),
          h(ScrollRevealGroup, { durationMs: 0 }, () => h('div', { style: { height: `${height}px` } })),
        ],
      },
      { attachTo: document.body },
    );
    root.scrollTop = scroll;
    // The observer reports after the frame that saw the scroll.
    for (let frame = 0; frame < 3; frame += 1) await new Promise(requestAnimationFrame);
    await nextTick();
    const group = wrapper.findComponent(ScrollRevealGroup).element as HTMLElement;
    expect(group.style.opacity).toBe(opacity);
  });
});

describe.each(Directions)('MarqueeGroup in a %s page', (dir) => {
  const marquee = (direction: MarqueeGroupDirection, style = ''): void =>
    mountIn(dir, () =>
      h(MarqueeGroup, { direction, style }, () =>
        [1, 2, 3, 4, 5, 6].map((n) => h('span', { style: 'width: 120px; height: 40px; flex: none' }, `Item ${n}`)),
      ),
    );

  it.each([MarqueeGroupDirection.Left, MarqueeGroupDirection.Right])(
    'keeps content over the whole box all the way %s',
    (direction) => {
      marquee(direction);
      const box = boxOf('[role="marquee"]');
      for (const fraction of [0, 0.5, 0.999]) {
        moveTo(find('[role="marquee"]'), fraction);
        const track = find('[role="marquee"] > div').getBoundingClientRect();
        expect(track.left).toBeLessThanOrEqual(box.left + 1);
        expect(track.right).toBeGreaterThanOrEqual(box.right - 1);
      }
    },
  );

  it.each([
    [MarqueeGroupDirection.Left, ''],
    [MarqueeGroupDirection.Up, 'height: 100px'],
  ])('shows its pause button beside content longer than the box, scrolling %s', (direction, style) => {
    marquee(direction, style);
    const box = boxOf('[role="marquee"]');
    const button = boxOf('[role="marquee"] button');
    expect(button.left).toBeGreaterThanOrEqual(box.left - 1);
    expect(button.right).toBeLessThanOrEqual(box.right + 1);
    expect(button.top).toBeGreaterThanOrEqual(box.top - 1);
    expect(button.bottom).toBeLessThanOrEqual(box.bottom + 1);
    const front = document.elementFromPoint(button.left + button.width / 2, button.top + button.height / 2);
    expect(front?.closest('button')?.textContent).toContain('Pause animation');
  });
});
