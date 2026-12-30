import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import { cdp, page, server, userEvent } from 'vitest/browser';
/* Brings the Playwright provider's typing of `cdp()` (its `send`) into the test's type graph. */
import type {} from '@vitest/browser-playwright';
import { Drawer, DrawerContent, DrawerTitle } from '@src/presentation/overlays/drawer';
import '@src/index.css';

/*
 * Outside dismissal and touch drag with real input. The modal focus scope makes everything outside the panel inert,
 * the scrim beside it included, so only real hit testing shows whether an outside tap reaches anything; and only a
 * real touch shows whether the browser keeps a handle drag or takes it back as a scroll with `pointercancel`.
 * Chromium drives a finger through the DevTools protocol; the other engines click with the mouse and replay the
 * pointer stream a finger produces.
 */

const Phone = { width: 390, height: 844 } as const;

let wrapper: VueWrapper | null = null;
let changes: Array<boolean> = [];

beforeAll(async () => {
  await page.viewport(Phone.width, Phone.height);
});

afterAll(async () => {
  await page.viewport(414, 896);
});

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  changes = [];
  document.body.innerHTML = '';
});

const dialog = (): HTMLElement | null => document.querySelector<HTMLElement>('[role=dialog]');

/** Waits for the open state, then jumps the entry motion to its resting frame. */
async function settle(): Promise<HTMLElement> {
  await expect.poll(() => dialog()?.getAttribute('data-state')).toBe('open');
  for (const animation of document.getAnimations()) animation.finish();
  await new Promise((resolve) => setTimeout(resolve, 250));
  return dialog()!;
}

/** The test frame is scaled into the runner's window; the protocol speaks the window's coordinates. */
function toWindow(x: number, y: number): { x: number; y: number } {
  const frame = window.frameElement?.getBoundingClientRect();
  const scale = frame ? frame.width / window.innerWidth : 1;
  return { x: (frame?.left ?? 0) + x * scale, y: (frame?.top ?? 0) + y * scale };
}

/** A finger down at the first point, through the rest, then up — Chromium only. */
async function finger(
  start: { x: number; y: number },
  path: ReadonlyArray<{ x: number; y: number }> = [],
): Promise<void> {
  const session = cdp();
  const first = toWindow(start.x, start.y);
  const rest = path.map((point) => toWindow(point.x, point.y));
  await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [first] });
  for (const point of rest) {
    await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [point] });
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
}

/** A tap where a finger (Chromium) or the mouse lands, hit-tested by the browser. */
async function tapAt(x: number, y: number): Promise<void> {
  if (server.browser === 'chromium') await finger({ x, y });
  else await userEvent.click(page.elementLocator(document.documentElement), { position: { x, y }, force: true });
}

/** The pointer stream a finger produces on the element, for engines without a touch driver. */
function replayTouch(target: Element, fromY: number, toY: number, end: 'pointerup' | 'pointercancel'): void {
  const fire = (type: string, clientY: number): void => {
    target.dispatchEvent(
      new PointerEvent(type, {
        bubbles: true,
        cancelable: true,
        pointerId: 11,
        pointerType: 'touch',
        isPrimary: true,
        button: type === 'pointermove' ? -1 : 0,
        clientX: Phone.width / 2,
        clientY,
      }),
    );
  };
  fire('pointerdown', fromY);
  for (let step = 1; step <= 10; step += 1) fire('pointermove', fromY + ((toY - fromY) * step) / 10);
  fire(end, toY);
}

function mountSheet(
  sheetProps: Record<string, unknown> = {},
  root: Record<string, unknown> = {},
  body = 'height: 200px',
): void {
  wrapper = mount(Drawer, {
    props: {
      open: true,
      side: 'bottom',
      'onUpdate:open': (value: boolean) => changes.push(value),
      ...root,
    },
    slots: {
      default: () =>
        h(DrawerContent, { snapPoints: ['content', 'full'], ...sheetProps }, () => [
          h(DrawerTitle, null, () => 'More'),
          h('p', { style: body }, 'Places'),
        ]),
    },
    attachTo: document.body,
  });
}

/** A finger (Chromium) or its replayed pointer stream from `fromY` to `toY` on the handle, then up. */
async function dragHandle(handle: HTMLElement, fromY: number, toY: number): Promise<void> {
  if (server.browser === 'chromium') {
    const path = Array.from({ length: 10 }, (_, step) => ({
      x: Phone.width / 2,
      y: fromY + ((toY - fromY) * (step + 1)) / 10,
    }));
    await finger({ x: Phone.width / 2, y: fromY }, path);
  } else {
    replayTouch(handle, fromY, toY, 'pointerup');
  }
}

describe('Drawer sheet on a phone', () => {
  it('closes on a tap outside the sheet, and not on a tap inside it', async () => {
    mountSheet();
    const panel = await settle();
    const inside = panel.getBoundingClientRect();
    await tapAt(Phone.width / 2, inside.top + inside.height / 2);
    await nextTick();
    expect(changes).toEqual([]);

    await tapAt(Phone.width / 2, 120);
    await expect.poll(() => changes).toEqual([false]);
  });

  it('stays open on an outside tap when outside dismissal is off', async () => {
    mountSheet({}, { canDismissOnOutsideClick: false });
    await settle();
    await tapAt(Phone.width / 2, 120);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(changes).toEqual([]);
  });

  it('keeps a finger drag on its handle and closes when dragged below the lowest height', async () => {
    mountSheet();
    const panel = await settle();
    const handle = panel.querySelector<HTMLElement>('[role=separator]')!;
    expect(getComputedStyle(handle).touchAction).toBe('none');
    const box = handle.getBoundingClientRect();
    const start = box.top + box.height / 2;

    await dragHandle(handle, start, start + 300);
    await expect.poll(() => changes).toEqual([false]);
  });

  it('returns to its height when the browser cancels the drag', async () => {
    mountSheet();
    const panel = await settle();
    const handle = panel.querySelector<HTMLElement>('[role=separator]')!;
    const box = handle.getBoundingClientRect();
    replayTouch(handle, box.top + 4, box.top + 304, 'pointercancel');
    await nextTick();
    expect(changes).toEqual([]);
    expect(panel.getAttribute('data-snap')).toBe('content');
    expect(panel.style.height).toBe('');
  });

  it('rounds its top corners and translates down while dragged below the lowest height', async () => {
    mountSheet();
    const panel = await settle();
    expect(parseFloat(getComputedStyle(panel).borderTopLeftRadius)).toBeGreaterThan(0);
    const handle = panel.querySelector<HTMLElement>('[role=separator]')!;
    const box = handle.getBoundingClientRect();
    const bottom = panel.getBoundingClientRect().bottom;
    const fire = (type: string, clientY: number): void => {
      handle.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 12,
          pointerType: 'touch',
          isPrimary: true,
          button: type === 'pointermove' ? -1 : 0,
          clientX: Phone.width / 2,
          clientY,
        }),
      );
    };
    fire('pointerdown', box.top + 4);
    fire('pointermove', box.top + 44);
    await nextTick();
    expect(panel.getBoundingClientRect().bottom - bottom).toBeCloseTo(40, 0);
    fire('pointercancel', box.top + 44);
    await expect.poll(() => Math.round(panel.getBoundingClientRect().bottom)).toBe(Math.round(bottom));
  });

  it('settles a drag between rests at the nearest', async () => {
    mountSheet({ snapPoints: ['half', 'full'] });
    const panel = await settle();
    expect(panel.getAttribute('data-snap')).toBe('half');
    const handle = panel.querySelector<HTMLElement>('[role=separator]')!;
    const box = handle.getBoundingClientRect();
    const start = box.top + box.height / 2;

    await dragHandle(handle, start, start - Phone.height / 3);
    await expect.poll(() => panel.getAttribute('data-snap')).toBe('full');
    expect(changes).toEqual([]);
  });

  it('fits a content rest to its content', async () => {
    mountSheet({ snapPoints: ['content'] });
    const panel = await settle();
    const height = panel.getBoundingClientRect().height;
    expect(height).toBeGreaterThan(200);
    expect(height).toBeLessThan(Phone.height / 2);
  });
});

describe('Drawer sheet heights', () => {
  const rests = [
    ['peek', Phone.height * 0.25],
    ['half', Phone.height * 0.5],
    ['tall', Phone.height * 0.75],
    ['full', Phone.height - 48],
  ] as const;

  it.each(rests)('rests at %s of the viewport', async (snap, expected) => {
    mountSheet({ snapPoints: [snap] });
    const panel = await settle();
    expect(Math.abs(panel.getBoundingClientRect().height - expected)).toBeLessThanOrEqual(2);
  });

  it('never takes the size class on a sheet, even with an explicit size', async () => {
    mountSheet({ snapPoints: ['full'], size: 'md' });
    const panel = await settle();
    expect(panel.getBoundingClientRect().height).toBeGreaterThan(Phone.height * 0.6);
    expect(panel.className).not.toContain('max-h-[60vh]');
  });

  it('opens clean after a drag that a close cut short', async () => {
    mountSheet({ snapPoints: ['half', 'full'] });
    let panel = await settle();
    const handle = panel.querySelector<HTMLElement>('[role=separator]')!;
    const box = handle.getBoundingClientRect();
    const fire = (type: string, clientY: number): void => {
      handle.dispatchEvent(
        new PointerEvent(type, {
          bubbles: true,
          cancelable: true,
          pointerId: 13,
          pointerType: 'touch',
          isPrimary: true,
          button: type === 'pointermove' ? -1 : 0,
          clientX: Phone.width / 2,
          clientY,
        }),
      );
    };
    fire('pointerdown', box.top + 4);
    fire('pointermove', box.top - 60);
    await nextTick();
    expect(panel.style.height).not.toBe('');

    await wrapper!.setProps({ open: false });
    await expect.poll(() => dialog()).toBeNull();
    await wrapper!.setProps({ open: true });
    panel = await settle();
    expect(panel.style.height).toBe('');
    expect(panel.getAttribute('data-snap')).toBe('half');
    expect(Math.abs(panel.getBoundingClientRect().height - Phone.height * 0.5)).toBeLessThanOrEqual(2);
  });
});

describe('Drawer', () => {
  it('closes on a click outside the panel, and not on one inside it', async () => {
    wrapper = mount(Drawer, {
      props: { open: true, side: 'start', 'onUpdate:open': (value: boolean) => changes.push(value) },
      slots: {
        default: () =>
          h(DrawerContent, { style: 'width: 280px' }, () => [
            h(DrawerTitle, null, () => 'Navigation'),
            h('p', 'Places'),
          ]),
      },
      attachTo: document.body,
    });
    await settle();
    await tapAt(100, 400);
    await nextTick();
    expect(changes).toEqual([]);

    await tapAt(340, 400);
    await expect.poll(() => changes).toEqual([false]);
  });
});
