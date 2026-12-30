import { mount, type VueWrapper } from '@vue/test-utils';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { defineComponent, h, nextTick, ref, useTemplateRef, type Ref, type VNode } from 'vue';

import { AnimatedLayout, useFlip } from '@src/foundation/animation';

/*
 * `useFlip` and `AnimatedLayout` over real layout: a reflow that no update of the list caused, then a reorder. The
 * first frame of each run tells where the move started.
 */

/** Long enough that a run is still under way when it is read. */
const RunMs = 60_000;
/** Three items to a line. */
const Wide = 350;
/** Two items to a line, so the fourth item moves over by one. */
const Narrow = 250;

const Six = ['a', 'b', 'c', 'd', 'e', 'f'];
const itemStyle = { width: '100px', height: '20px' };
const listStyle = { display: 'flex', flexWrap: 'wrap', margin: '0', padding: '0', listStyle: 'none' } as const;

type Offsets = Record<string, [number, number]>;

let wrapper: VueWrapper | null = null;

beforeEach(async () => {
  await page.viewport(Wide, 896);
});

afterEach(() => {
  wrapper?.unmount();
  wrapper = null;
  document.body.innerHTML = '';
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

afterAll(async () => {
  await page.viewport(414, 896);
});

/** Waits until a reflow has reached whatever follows it and the kept boxes are read again. */
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 250));

const items = (): Array<HTMLElement> => [...document.querySelectorAll<HTMLElement>('[data-item]')];
const runs = (): Array<Animation> => items().flatMap((item) => item.getAnimations());

function placesOf(): Offsets {
  const places: Offsets = {};
  for (const item of items()) {
    const { x, y } = item.getBoundingClientRect();
    places[item.textContent!] = [x, y];
  }
  return places;
}

/** The offset the run of each moving item starts from. */
function startsOf(): Offsets {
  const starts: Offsets = {};
  for (const item of items()) {
    const [run] = item.getAnimations();
    if (!run) continue;
    const [frame] = (run.effect as KeyframeEffect).getKeyframes();
    const [, x, y] = /translate\((-?[\d.]+)px(?:, (-?[\d.]+)px)?\)/.exec(String(frame!.transform))!;
    starts[item.textContent!] = [Math.round(Number(x)), Math.round(Number(y ?? 0))];
  }
  return starts;
}

/** Applies `change`; returns where the runs start beside the moves the items really made. */
async function move(change: () => void): Promise<{ readonly started: Offsets; readonly made: Offsets }> {
  const before = placesOf();
  change();
  await nextTick();
  const started = startsOf();
  for (const run of runs()) run.cancel();
  const made: Offsets = {};
  for (const [name, [x, y]] of Object.entries(placesOf())) {
    const [wasX, wasY] = before[name]!;
    if (wasX !== x || wasY !== y) made[name] = [Math.round(wasX - x), Math.round(wasY - y)];
  }
  return { started, made };
}

const Row = defineComponent({
  props: { name: { type: String, required: true }, order: { type: String, required: true } },
  setup(props) {
    const el = useTemplateRef<HTMLElement>('el');
    useFlip(el, () => props.order, { durationMs: RunMs });
    return () => h('li', { ref: 'el', 'data-item': '', style: itemStyle }, props.name);
  },
});

/** Mounts a list whose rows each run `useFlip`, under a banner that can be shown later. */
function mountRows(names: Array<string>, around: (rows: Array<VNode>) => Array<VNode> = (rows) => rows) {
  const order = ref(names);
  const hasBanner = ref(false);
  wrapper = mount(
    () => [
      hasBanner.value ? h('div', { style: { height: '50px' } }) : null,
      h(
        'ul',
        { style: listStyle },
        around(order.value.map((name) => h(Row, { key: name, name, order: order.value.join() }))),
      ),
    ],
    { attachTo: document.body },
  );
  return { order, hasBanner };
}

/** Mounts one `AnimatedLayout` for each list of names. */
function mountGroups(...names: Array<Array<string>>): Array<Ref<Array<string>>> {
  const orders = names.map((group) => ref(group));
  wrapper = mount(
    () =>
      orders.map((order) =>
        h(AnimatedLayout, { durationMs: RunMs, style: listStyle }, () =>
          order.value.map((name) => h('div', { key: name, 'data-item': '', style: itemStyle }, name)),
        ),
      ),
    { attachTo: document.body },
  );
  return orders;
}

const many = (from: number, count: number): Array<string> =>
  Array.from({ length: count }, (_, index) => `item ${from + index}`);

describe.each([
  { title: 'useFlip', mountOne: (): Ref<Array<string>> => mountRows(Six).order },
  { title: 'AnimatedLayout', mountOne: (): Ref<Array<string>> => mountGroups(Six)[0]! },
])('$title after a viewport resize', ({ mountOne }) => {
  const swapped = ['d', 'b', 'c', 'a', 'e', 'f'];

  it('starts the next move from where the items stood after the resize', async () => {
    const order = mountOne();
    await settle();
    await page.viewport(Narrow, 896);
    await settle();
    const { started, made } = await move(() => (order.value = swapped));
    expect(made).toEqual({ a: [-100, -20], d: [100, 20] });
    expect(started).toEqual(made);
  });

  it('reads the box again when a run that the resize found under way ends', async () => {
    const order = mountOne();
    await settle();
    order.value = swapped;
    await nextTick();
    await page.viewport(Narrow, 896);
    await settle();
    for (const run of runs()) run.finish();
    await settle();
    const { started, made } = await move(() => (order.value = Six));
    expect(made).toEqual({ a: [100, 20], d: [-100, -20] });
    expect(started).toEqual(made);
  });

  it('moves at once an item whose run the resize found under way', async () => {
    const order = mountOne();
    await settle();
    order.value = swapped;
    await nextTick();
    await page.viewport(Narrow, 896);
    await settle();
    order.value = Six;
    await nextTick();
    expect(runs()).toHaveLength(0);
  });

  it('moves at once a list that was hidden when its boxes were read again', async () => {
    const order = mountOne();
    await settle();
    const list = items()[0]!.parentElement!;
    list.style.display = 'none';
    await page.viewport(Narrow, 896);
    await settle();
    list.style.display = 'flex';
    order.value = swapped;
    await nextTick();
    expect(runs()).toHaveLength(0);
  });
});

describe('useFlip', () => {
  it.each([
    { title: 'the list', around: undefined },
    {
      title: 'the list past a box of `display: contents`',
      around: (rows: Array<VNode>) => [h('div', { style: { display: 'contents' } }, rows)],
    },
  ])('reads a row against $title, so content an earlier update put above it adds nothing', async ({ around }) => {
    const { order, hasBanner } = mountRows(['a', 'b', 'c'], around);
    await settle();
    hasBanner.value = true;
    await settle();
    const { started, made } = await move(() => (order.value = ['b', 'a', 'c']));
    expect(made).toEqual({ a: [-100, 0], b: [100, 0] });
    expect(started).toEqual(made);
  });

  it('reads 200 rows once each after a resize, through one observer', async () => {
    const Platform = window.ResizeObserver;
    let observers = 0;
    vi.stubGlobal(
      'ResizeObserver',
      class extends Platform {
        constructor(callback: ResizeObserverCallback) {
          super(callback);
          observers += 1;
        }
      },
    );
    mountRows(many(0, 200));
    await settle();
    const reads = vi.spyOn(Element.prototype, 'getBoundingClientRect');
    await page.viewport(Narrow, 896);
    await settle();
    const rows = reads.mock.contexts.filter((element) => (element as Element).matches('[data-item]'));
    expect(observers).toBe(1);
    expect(rows).toHaveLength(200);
    expect(new Set(rows).size).toBe(200);
    const disconnects = vi.spyOn(Platform.prototype, 'disconnect');
    wrapper!.unmount();
    wrapper = null;
    expect(disconnects).toHaveBeenCalledOnce();
  });
});

describe('AnimatedLayout', () => {
  it('reads 200 items once each after a resize has stopped, through one listener for all groups', async () => {
    const added = vi.spyOn(window, 'addEventListener');
    const removed = vi.spyOn(window, 'removeEventListener');
    mountGroups(many(0, 100), many(100, 100));
    await settle();
    const reads = vi.spyOn(Element.prototype, 'getBoundingClientRect');
    // A window that is dragged narrower reports its size frame after frame.
    for (let frame = 0; frame < 5; frame += 1) {
      window.dispatchEvent(new Event('resize'));
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }
    await page.viewport(Narrow, 896);
    expect(reads).not.toHaveBeenCalled();
    await settle();
    expect(reads).toHaveBeenCalledTimes(200);
    expect(new Set(reads.mock.contexts).size).toBe(200);
    expect(added.mock.calls.filter(([type]) => type === 'resize')).toHaveLength(1);
    wrapper!.unmount();
    wrapper = null;
    expect(removed.mock.calls.filter(([type]) => type === 'resize')).toHaveLength(1);
  });

  it('moves the children at once while the viewport is still resizing', async () => {
    const [order] = mountGroups(Six);
    await settle();
    window.dispatchEvent(new Event('resize'));
    order!.value = ['d', 'b', 'c', 'a', 'e', 'f'];
    await nextTick();
    expect(runs()).toHaveLength(0);
  });
});
