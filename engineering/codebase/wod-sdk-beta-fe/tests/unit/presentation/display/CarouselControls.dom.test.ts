import { describe, expect, it, vi } from 'vitest';
import { h, nextTick, ref } from 'vue';
import { mount, type VueWrapper } from '@vue/test-utils';
import { settle } from '../../../support/Async';
import {
  Carousel,
  CarouselControls,
  CarouselDots,
  CarouselNavVariant,
  CarouselNext,
  CarouselPrev,
  CarouselSlide,
  CarouselSlides,
  CarouselViewport,
} from '@src/presentation/display';

/*
 * F09: hover-only arrows, the glass arrow, one-slide arrows that let a click through, and a capture-free touch swipe
 * (harvest v0.2 #19–#21). Layout and real hover live in `CarouselSwipe.browser.test.ts`; this file pins the classes,
 * the attributes and the swipe arithmetic.
 */

interface Options {
  readonly slides?: number;
  readonly controls?: CarouselControls;
  readonly variant?: CarouselNavVariant;
  readonly canLoop?: boolean;
  readonly canSwipe?: boolean;
  readonly onSlideClick?: () => void;
  readonly style?: string;
}

async function mountCarousel(options: Options = {}): Promise<VueWrapper> {
  const slides = Array.from({ length: options.slides ?? 3 }, (_unused, i) => i);
  const wrapper = mount(
    {
      render: () =>
        h(Carousel, { controls: options.controls, canLoop: options.canLoop, style: options.style }, () => [
          h(CarouselViewport, { canSwipe: options.canSwipe }, () =>
            h(CarouselSlides, null, () =>
              slides.map((i) =>
                h(CarouselSlide, { key: i }, () => [
                  h('a', { href: `#slide-${i}`, onClick: options.onSlideClick }, `Slide ${i + 1}`),
                  h('input', { type: 'range', 'aria-label': `Range ${i + 1}` }),
                ]),
              ),
            ),
          ),
          h(CarouselPrev, { variant: options.variant }),
          h(CarouselNext, { variant: options.variant }),
        ]),
    },
    { attachTo: document.body },
  );
  await settle();
  return wrapper;
}

const prev = (wrapper: VueWrapper): HTMLButtonElement =>
  wrapper.get<HTMLButtonElement>('[aria-label="Previous slide"]').element;
const next = (wrapper: VueWrapper): HTMLButtonElement =>
  wrapper.get<HTMLButtonElement>('[aria-label="Next slide"]').element;
const viewport = (wrapper: VueWrapper): HTMLElement =>
  wrapper.get<HTMLElement>('[aria-roledescription="carousel"]').element;
const indexOf = (wrapper: VueWrapper): number | undefined =>
  wrapper.findComponent(Carousel).emitted<[number]>('update:index')?.at(-1)?.[0];
const moves = (wrapper: VueWrapper): number => wrapper.findComponent(Carousel).emitted('update:index')?.length ?? 0;

/** A pointer stroke on `target`, bubbling to the viewport the way implicit touch capture delivers it. */
async function stroke(
  target: Element,
  from: { x: number; y: number },
  to: { x: number; y: number },
  pointerType = 'touch',
  end: 'pointerup' | 'pointercancel' = 'pointerup',
): Promise<void> {
  const init = { bubbles: true, cancelable: true, pointerId: 7, pointerType, isPrimary: true, button: 0 };
  target.dispatchEvent(new PointerEvent('pointerdown', { ...init, clientX: from.x, clientY: from.y }));
  target.dispatchEvent(new PointerEvent('pointermove', { ...init, clientX: to.x, clientY: to.y }));
  target.dispatchEvent(new PointerEvent(end, { ...init, clientX: to.x, clientY: to.y }));
  await nextTick();
}

describe('Carousel controls', () => {
  it('shows the arrows always by default', async () => {
    const wrapper = await mountCarousel();
    expect(wrapper.get('div').classes()).toContain('group/carousel');
    expect(next(wrapper).className).not.toContain('opacity-0');
  });

  it('hides the arrows until hover or focus within, and keeps them where the device cannot hover', async () => {
    const wrapper = await mountCarousel({ controls: CarouselControls.Hover, canLoop: true });
    for (const arrow of [prev(wrapper), next(wrapper)]) {
      expect(arrow.className).toContain('opacity-0');
      expect(arrow.className).toContain('group-hover/carousel:opacity-100');
      expect(arrow.className).toContain('group-focus-within/carousel:opacity-100');
      expect(arrow.className).toContain('[@media(hover:none)]:opacity-100');
    }
  });

  it('paints the glass arrow, and the surface arrow by default', async () => {
    const glass = await mountCarousel({ variant: CarouselNavVariant.Glass });
    expect(next(glass).className).toContain('surface-blur-md');
    expect(next(glass).className).toContain('text-white');
    expect(next(glass).className).not.toContain('ring-border');
    const surface = await mountCarousel();
    expect(next(surface).className).toContain('ring-border');
  });

  it('disables, dims and makes inert both arrows of a one-slide carousel, looping or not', async () => {
    for (const canLoop of [false, true]) {
      const wrapper = await mountCarousel({ slides: 1, canLoop });
      for (const arrow of [prev(wrapper), next(wrapper)]) {
        expect(arrow.disabled).toBe(true);
        expect(arrow.hasAttribute('inert')).toBe(true);
        expect(arrow.className).toContain('pointer-events-none');
        expect(arrow.className).toContain('opacity-40');
      }
    }
  });

  it('dims a one-slide hover arrow to 40% on reveal rather than full strength', async () => {
    const wrapper = await mountCarousel({ slides: 1, controls: CarouselControls.Hover });
    const classes = next(wrapper).className.split(' ');
    expect(classes).toContain('opacity-0');
    expect(classes).toContain('group-hover/carousel:opacity-40');
    expect(classes).not.toContain('group-hover/carousel:opacity-100');
  });

  it('keeps an edge arrow disabled but reachable to assistive technology', async () => {
    const wrapper = await mountCarousel({ slides: 2 });
    expect(prev(wrapper).disabled).toBe(true);
    expect(prev(wrapper).hasAttribute('inert')).toBe(false);
    expect(next(wrapper).disabled).toBe(false);
  });
});

describe('Carousel parts', () => {
  it('counts `slideCount` slides even when the track renders fewer', async () => {
    const wrapper = mount({
      render: () =>
        h(Carousel, { slideCount: 5 }, () => [
          h(CarouselSlides, null, () => [h(CarouselSlide, () => 'one'), h(CarouselSlide, () => 'two')]),
          h(CarouselDots),
        ]),
    });
    await nextTick();
    expect(wrapper.findAll('[aria-label^="Go to slide"]')).toHaveLength(5);
  });

  it('places a slide among `slideCount`, as the dots do', async () => {
    const wrapper = mount(Carousel, {
      props: { slideCount: 5 },
      slots: { default: () => h(CarouselSlides, () => h('p')) },
    });
    await nextTick();
    expect(wrapper.get('[aria-roledescription="slide"]').attributes('aria-label')).toBe('1 of 5');
  });

  it('keeps the starting slide while there are no slides to step through', async () => {
    const wrapper = mount(Carousel, { props: { defaultIndex: 2 }, slots: { default: () => h(CarouselViewport) } });
    await settle();
    await wrapper.get('[aria-roledescription="carousel"]').trigger('keydown', { key: 'ArrowRight' });
    expect(wrapper.emitted('update:index')).toBeUndefined();
  });

  describe('when the slide on screen is removed', () => {
    function mountShrinking(props: Record<string, unknown>, first: Array<number> = [0, 1, 2]) {
      const slides = ref(first);
      const wrapper = mount(() =>
        h(Carousel, props, () => h(CarouselSlides, () => slides.value.map((i) => h('p', { key: i }, `Slide ${i}`)))),
      );
      const shown = (): Array<string> =>
        wrapper.findAll('[aria-roledescription="slide"]:not([inert])').map((slide) => slide.text());
      return { slides, shown, emitted: () => wrapper.findComponent(Carousel).emitted('update:index') };
    }

    it('moves an uncontrolled carousel to the last one left, and says so', async () => {
      const { slides, shown, emitted } = mountShrinking({ defaultIndex: 2 });
      await settle();
      slides.value = [0, 1];
      await settle();
      expect(shown()).toEqual(['Slide 1']);
      expect(emitted()).toEqual([[1]]);
      slides.value = [0, 1, 2];
      await settle();
      expect(shown()).toEqual(['Slide 1']);
    });

    it('keeps the starting slide until enough slides exist', async () => {
      const { slides, shown, emitted } = mountShrinking({ defaultIndex: 2 }, [0]);
      await settle();
      slides.value = [0, 1, 2, 3, 4];
      await settle();
      expect(shown()).toEqual(['Slide 2']);
      expect(emitted()).toBeUndefined();
    });

    it('moves it also when the slides are cleared and then refilled shorter', async () => {
      const { slides, shown, emitted } = mountShrinking({ defaultIndex: 2 });
      await settle();
      slides.value = [];
      await settle();
      slides.value = [0, 1];
      await settle();
      expect(shown()).toEqual(['Slide 1']);
      expect(emitted()).toEqual([[1]]);
    });

    it('leaves a controlled index to its owner', async () => {
      const { slides, emitted } = mountShrinking({ index: 2 });
      await settle();
      slides.value = [0, 1];
      await settle();
      expect(emitted()).toBeUndefined();
    });
  });

  describe('when the index points past the slides', () => {
    async function mountPast() {
      const slides = ref([1, 2, 3]);
      const wrapper = mount(
        () =>
          h(Carousel, { defaultIndex: 7 }, () => [
            h(CarouselViewport, () =>
              h(CarouselSlides, () => slides.value.map((i) => h('p', { key: i }, `Slide ${i}`))),
            ),
            h(CarouselPrev),
            h(CarouselNext),
            h(CarouselDots),
          ]),
        { attachTo: document.body },
      );
      await settle();
      const shown = (): Array<string> =>
        wrapper.findAll('[aria-roledescription="slide"]:not([inert])').map((slide) => slide.text());
      const currentDot = (): string | undefined => wrapper.find('[aria-current="true"]').attributes('aria-label');
      const fill = async (total: number): Promise<void> => {
        slides.value = Array.from({ length: total }, (_unused, i) => i + 1);
        await settle();
      };
      return {
        wrapper,
        shown,
        currentDot,
        fill,
        emitted: () => wrapper.findComponent(Carousel).emitted('update:index'),
      };
    }

    it('draws the nearest slide and says nothing, then lands on the wanted one', async () => {
      const { wrapper, shown, currentDot, fill, emitted } = await mountPast();
      expect([shown(), currentDot()]).toEqual([['Slide 3'], 'Go to slide 3']);
      expect([prev(wrapper).disabled, next(wrapper).disabled]).toEqual([false, true]);
      await fill(8);
      expect([shown(), currentDot()]).toEqual([['Slide 8'], 'Go to slide 8']);
      expect(emitted()).toBeUndefined();
    });

    it('keeps the wanted slide while the slides shrink before they reach it', async () => {
      const { shown, fill, emitted } = await mountPast();
      await fill(1);
      expect(shown()).toEqual(['Slide 1']);
      await fill(8);
      expect(shown()).toEqual(['Slide 8']);
      expect(emitted()).toBeUndefined();
    });

    it('steps from the slide on screen, and a step that reaches no other one changes nothing', async () => {
      const { wrapper, shown, emitted } = await mountPast();
      await wrapper.get('[aria-roledescription="carousel"]').trigger('keydown', { key: 'ArrowRight' });
      expect(emitted()).toBeUndefined();
      prev(wrapper).click();
      await settle();
      expect(shown()).toEqual(['Slide 2']);
      expect(emitted()).toEqual([[1]]);
    });
  });

  it("forwards each arrow's caller attributes, listeners and slot to its button, and exposes it", async () => {
    const onClick = vi.fn((event: Event) => event.preventDefault());
    const wrapper = mount(
      {
        render: () =>
          h(Carousel, { slideCount: 3, defaultIndex: 1 }, () => [
            h(CarouselPrev, { class: 'back-arrow', 'aria-label': 'Back' }, () => 'Go back'),
            h(CarouselNext, { onClick }),
          ]),
      },
      { attachTo: document.body },
    );
    await settle();
    const back = wrapper.get('[aria-label="Back"]');
    expect(back.classes()).toEqual(expect.arrayContaining(['back-arrow', 'start-2']));
    expect(back.text()).toBe('Go back');
    expect(wrapper.findComponent(CarouselPrev).vm.el).toBe(back.element);
    expect(next(wrapper).className).toContain('end-2');
    next(wrapper).click();
    await nextTick();
    expect(onClick).toHaveBeenCalledOnce();
    expect(wrapper.findComponent(Carousel).emitted('update:index')).toBeUndefined();
    (back.element as HTMLButtonElement).click();
    expect(wrapper.findComponent(Carousel).emitted('update:index')).toEqual([[0]]);
  });
});

describe('Carousel direction', () => {
  it.each([
    ['direction: ltr', 'ArrowRight', 'ArrowLeft', -1],
    ['direction: rtl', 'ArrowLeft', 'ArrowRight', 1],
  ])('with %s, %s and a swipe toward the next slide step forward', async (style, forward, back, sign) => {
    const wrapper = await mountCarousel({ style });
    const frame = wrapper.get('[aria-roledescription="carousel"]');
    // happy-dom does not inherit `direction`.
    (frame.element as HTMLElement).style.cssText = style;
    await frame.trigger('keydown', { key: forward });
    expect(indexOf(wrapper)).toBe(1);
    await frame.trigger('keydown', { key: back });
    expect(indexOf(wrapper)).toBe(0);
    await stroke(frame.element, { x: 150, y: 40 }, { x: 150 + sign * 100, y: 40 });
    expect(indexOf(wrapper)).toBe(1);
    await stroke(frame.element, { x: 150, y: 40 }, { x: 150 - sign * 100, y: 40 });
    expect(indexOf(wrapper)).toBe(0);
  });
});

describe('Carousel swipe', () => {
  it('steps exactly one slide per swipe, either way', async () => {
    const wrapper = await mountCarousel();
    const link = wrapper.get('a').element;
    await stroke(link, { x: 300, y: 40 }, { x: 20, y: 50 });
    expect(indexOf(wrapper)).toBe(1);
    expect(moves(wrapper)).toBe(1);
    await stroke(viewport(wrapper), { x: 20, y: 40 }, { x: 200, y: 40 });
    expect(indexOf(wrapper)).toBe(0);
    expect(moves(wrapper)).toBe(2);
  });

  it('ignores a short stroke, a mostly vertical one, a cancelled one and a mouse drag', async () => {
    const wrapper = await mountCarousel();
    const target = viewport(wrapper);
    await stroke(target, { x: 200, y: 40 }, { x: 160, y: 40 });
    await stroke(target, { x: 200, y: 40 }, { x: 120, y: 160 });
    await stroke(target, { x: 300, y: 40 }, { x: 20, y: 40 }, 'touch', 'pointercancel');
    await stroke(target, { x: 300, y: 40 }, { x: 20, y: 40 }, 'mouse');
    expect(moves(wrapper)).toBe(0);
  });

  it('leaves a stroke that starts on a form control to that control', async () => {
    const wrapper = await mountCarousel();
    await stroke(wrapper.get('input').element, { x: 300, y: 40 }, { x: 20, y: 40 });
    expect(moves(wrapper)).toBe(0);
  });

  it('does not swipe when turned off or with one slide, and only then leaves touch-action alone', async () => {
    const off = await mountCarousel({ canSwipe: false });
    await stroke(viewport(off), { x: 300, y: 40 }, { x: 20, y: 40 });
    expect(moves(off)).toBe(0);
    expect(viewport(off).className).not.toContain('touch-pan-y');

    const single = await mountCarousel({ slides: 1 });
    await stroke(viewport(single), { x: 300, y: 40 }, { x: 20, y: 40 });
    expect(moves(single)).toBe(0);
    expect(viewport(single).className).not.toContain('touch-pan-y');

    const on = await mountCarousel();
    expect(viewport(on).className).toContain('touch-pan-y');
    expect(viewport(on).className).toContain('touch-pinch-zoom');
  });

  it('swallows the click a swipe release fires, and no later one', async () => {
    const onSlideClick = vi.fn();
    const wrapper = await mountCarousel({ onSlideClick });
    const link = wrapper.get('a').element;
    await stroke(link, { x: 300, y: 40 }, { x: 20, y: 40 }, 'pen');
    link.click();
    expect(onSlideClick).not.toHaveBeenCalled();
    await new Promise((resolve) => setTimeout(resolve, 5));
    link.click();
    expect(onSlideClick).toHaveBeenCalledTimes(1);
  });

  it('lets a tap click the link it pressed', async () => {
    const onSlideClick = vi.fn();
    const wrapper = await mountCarousel({ onSlideClick });
    const link = wrapper.get('a').element;
    await stroke(link, { x: 100, y: 40 }, { x: 103, y: 41 });
    link.click();
    expect(onSlideClick).toHaveBeenCalledTimes(1);
    expect(moves(wrapper)).toBe(0);
  });

  it('drops the stroke when a second finger lands', async () => {
    const wrapper = await mountCarousel();
    const target = viewport(wrapper);
    const init = { bubbles: true, cancelable: true, pointerType: 'touch', button: 0 };
    target.dispatchEvent(new PointerEvent('pointerdown', { ...init, pointerId: 1, isPrimary: true, clientX: 300 }));
    target.dispatchEvent(new PointerEvent('pointerdown', { ...init, pointerId: 2, isPrimary: false, clientX: 320 }));
    target.dispatchEvent(new PointerEvent('pointerup', { ...init, pointerId: 1, isPrimary: true, clientX: 20 }));
    await nextTick();
    expect(moves(wrapper)).toBe(0);
  });
});
