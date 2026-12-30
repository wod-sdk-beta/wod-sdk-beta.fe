import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, ref, type VNode } from 'vue';
import '@src/index.css';
import { AnchoredPositioner, Portal } from '@src/foundation/primitives';
import { SelectPicker } from '@src/presentation/forms';

/* A move of the floating element must not redraw its content: a long list would redraw every row on each frame. */

let wrapper: VueWrapper | null = null;

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
  window.scrollTo(0, 0);
});

/** Renders the node in a tall page, under a header that stays in view, so a scroll moves what is anchored to it. */
function renderSticky(node: () => VNode): void {
  wrapper = mount(
    defineComponent({
      setup: () => () =>
        h('div', { style: 'height: 3000px' }, [h('div', { style: 'position: sticky; top: 8px' }, [node()])]),
    }),
    { attachTo: document.body },
  );
}

/** Waits until the browser has painted `count` more frames. */
async function frames(count: number): Promise<void> {
  for (let frame = 0; frame < count; frame += 1) await new Promise((resolve) => requestAnimationFrame(resolve));
}

/** Scrolls in steps, waiting at each for the element to follow; returns the positions it took. */
async function scrollAndFollow(positioned: HTMLElement): Promise<number> {
  const positions = new Set([positioned.style.transform]);
  for (let step = 1; step <= 5; step += 1) {
    const before = positioned.style.transform;
    window.scrollTo(0, step * 40);
    await expect.poll(() => positioned.style.transform).not.toBe(before);
    positions.add(positioned.style.transform);
  }
  return positions.size;
}

describe('AnchoredPositioner slot', () => {
  it('is drawn once through the first placement and every move, and again for new content', async () => {
    const anchor = ref<HTMLElement | null>(null);
    const label = ref('First');
    const draw = vi.fn(() => h('div', { 'data-content': '' }, label.value));
    renderSticky(() =>
      h('div', [
        h('button', { ref: anchor }, 'Anchor'),
        h(Portal, null, () =>
          h(AnchoredPositioner, { anchor: anchor.value, 'data-positioned': '' }, { default: draw }),
        ),
      ]),
    );
    await expect.poll(() => document.querySelector<HTMLElement>('[data-positioned]')?.style.transform).toBeTruthy();
    await frames(3);
    const positioned = document.querySelector<HTMLElement>('[data-positioned]')!;

    expect(await scrollAndFollow(positioned)).toBe(6);
    expect(draw).toHaveBeenCalledTimes(1);

    label.value = 'Second';
    await expect.poll(() => positioned.textContent).toBe('Second');
  });

  it('leaves the rows of a 1,000-row select picker alone while the page scrolls', async () => {
    const options = Array.from({ length: 1000 }, (_, index) => ({ value: index, label: `Row ${index}` }));
    let draws = 0;
    renderSticky(() =>
      h(
        SelectPicker,
        { options, defaultOpen: true, 'aria-label': 'Row' },
        { option: ({ option }: { option: { label: string } }) => ((draws += 1), option.label) },
      ),
    );
    await expect.poll(() => draws).toBeGreaterThanOrEqual(1000);
    await frames(10);
    const atOpen = draws;
    const positioned = document.querySelector<HTMLElement>('[role=dialog]')!.parentElement!;

    expect(await scrollAndFollow(positioned)).toBe(6);
    expect(draws - atOpen).toBe(0);
  });
});

describe('AnchoredPositioner in a panel that slides in', () => {
  it('lies beside its anchor as soon as the panel rests, though the anchor started out of sight', async () => {
    const anchor = ref<HTMLElement | null>(null);
    wrapper = mount(
      defineComponent({
        setup: () => () => [
          h('div', { style: 'position: fixed; inset: 0; overflow: auto' }, [
            h('div', { 'data-panel': '', style: 'height: 100%; padding-top: 8px; animation: sheet-in 100ms' }, [
              h('button', { ref: anchor }, 'Anchor'),
            ]),
          ]),
          h(Portal, null, () =>
            h(AnchoredPositioner, { anchor: anchor.value, offset: 6, 'data-positioned': '' }, () => 'Content'),
          ),
        ],
      }),
      { attachTo: document.body },
    );
    await expect.poll(() => document.querySelector('[data-positioned]')).not.toBeNull();
    const [slide] = document.querySelector('[data-panel]')!.getAnimations();
    await slide!.finished;
    await frames(2);

    const top = document.querySelector('[data-positioned]')!.getBoundingClientRect().top;
    expect(Math.round(top - anchor.value!.getBoundingClientRect().bottom)).toBe(6);
  });
});
