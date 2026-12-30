import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, type VNode } from 'vue';
import { cdp, page, userEvent } from 'vitest/browser';
import {
  ResizablePanel,
  ResizablePanelsLayout,
  ResizableSeparator,
  SwipeActionsLayout,
} from '@src/presentation/layout';
import { canEmulateCoarsePointer, useCoarsePointer, useFinePointer } from '../../../support/CoarsePointer';
import '@src/index.css';

/* What only a real pointer shows: capture, the click a press ends in, and the browser's own touch gestures. */

let wrapper: VueWrapper | null = null;

beforeEach(async () => {
  await page.viewport(800, 600);
});

afterEach(async () => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
  if (canEmulateCoarsePointer) await useFinePointer();
});

function show(render: () => VNode): void {
  wrapper = mount({ render }, { attachTo: document.body });
}

const get = (selector: string): HTMLElement => document.querySelector<HTMLElement>(selector)!;

/** Returns a point of the test's page as the browser window counts it. */
function toWindow(x: number, y: number): { x: number; y: number } {
  const frame = window.frameElement?.getBoundingClientRect();
  const scale = frame ? frame.width / window.innerWidth : 1;
  return { x: (frame?.left ?? 0) + x * scale, y: (frame?.top ?? 0) + y * scale };
}

/** Drags one finger from a point, by steps of 20px, `distance` to the right. */
async function dragFinger(x: number, y: number, distance: number): Promise<void> {
  await cdp().send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [toWindow(x, y)] });
  for (let moved = 20; moved <= Math.abs(distance); moved += 20) {
    const point = toWindow(x + Math.sign(distance) * moved, y);
    await cdp().send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] });
  }
  await cdp().send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

describe('SwipeActionsLayout', () => {
  function showRow(tag: 'a' | 'button'): Array<string> {
    const clicks: Array<string> = [];
    show(() =>
      h('div', { style: 'width: 400px' }, [
        h(SwipeActionsLayout, null, {
          default: () =>
            h(
              tag,
              {
                id: 'inner',
                href: tag === 'a' ? '#inner' : undefined,
                style: 'display: block; width: 100%; height: 48px',
                onClick: () => void clicks.push('inner'),
              },
              'Open the message',
            ),
          end: () => [h('button', { type: 'button' }, 'Archive'), h('button', { type: 'button' }, 'Delete')],
        }),
      ]),
    );
    return clicks;
  }

  const offsetOf = (): string => get('#inner').parentElement!.style.transform;

  it('gives a control inside the row its mouse click', async () => {
    const clicks = showRow('button');
    await userEvent.click(get('#inner'));
    expect(clicks).toEqual(['inner']);
  });

  it.each(['a', 'button'] as const)(
    'opens under a mouse drag that starts on a row %s, without a click',
    async (tag) => {
      const clicks = showRow(tag);
      const inner = get('#inner');
      await userEvent.dragAndDrop(inner, inner, {
        sourcePosition: { x: 300, y: 20 },
        targetPosition: { x: 100, y: 20 },
        steps: 10,
      } as never);
      expect(offsetOf()).toBe('translateX(-144px)');
      expect(clicks).toEqual([]);
    },
  );

  it.runIf(canEmulateCoarsePointer)('opens under a finger', async () => {
    const clicks = showRow('button');
    await useCoarsePointer();
    const box = get('#inner').getBoundingClientRect();
    await dragFinger(box.x + 300, box.y + 20, -200);
    await expect.poll(offsetOf).toBe('translateX(-144px)');
    expect(clicks).toEqual([]);
  });
});

describe('ResizableSeparator', () => {
  function showSplit(direction: 'ltr' | 'rtl' = 'ltr'): Array<ReadonlyArray<number>> {
    const sizes: Array<ReadonlyArray<number>> = [];
    show(() =>
      h('div', { style: 'width: 400px; height: 200px', dir: direction }, [
        h(
          ResizablePanelsLayout,
          { defaultSizes: [50, 50], 'onUpdate:sizes': (next: ReadonlyArray<number>) => void sizes.push(next) },
          () => [h(ResizablePanel), h(ResizableSeparator), h(ResizablePanel)],
        ),
      ]),
    );
    return sizes;
  }

  const separator = (): HTMLElement => get('[role=separator]');

  it.each([
    ['ltr', 75],
    ['rtl', 25],
  ] as const)('follows a mouse dragged to the right in %s', async (direction, share) => {
    const sizes = showSplit(direction);
    const pane = get('[data-panel-index]').parentElement!;
    const box = separator().getBoundingClientRect();
    await userEvent.dragAndDrop(separator(), pane, {
      sourcePosition: { x: 2, y: 50 },
      targetPosition: { x: box.x - pane.getBoundingClientRect().x + 2 + 100, y: 50 },
    });
    expect(sizes.at(-1)?.map(Math.round)).toEqual([share, 100 - share]);
  });

  it('resets on a double click, though the press before it was taken', async () => {
    const sizes = showSplit();
    separator().focus();
    await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
    expect(sizes.at(-1)).toEqual([60, 40]);
    await userEvent.dblClick(separator());
    expect(sizes.at(-1)).toEqual([50, 50]);
  });

  it.runIf(canEmulateCoarsePointer)('follows a finger that lands beside the thin rule', async () => {
    const sizes = showSplit();
    await useCoarsePointer();
    const box = separator().getBoundingClientRect();
    await dragFinger(box.x + 10, box.y + 50, 100);
    await expect.poll(() => sizes.at(-1)?.map(Math.round)).toEqual([75, 25]);
  });
});
