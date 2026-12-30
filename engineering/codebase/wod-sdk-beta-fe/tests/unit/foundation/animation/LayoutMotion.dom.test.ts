import { mount } from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, effectScope, Fragment, h, nextTick, ref, useTemplateRef } from 'vue';
import { AnimatedLayout, useFlip, type UseFlipOptions } from '@src/foundation/animation';

/*
 * `useFlip` and `AnimatedLayout` over a page the test lays out by hand: a box is ten pixels down for each element of
 * its tag before it, less the scroll around it. The frames a run starts from tell which move was animated.
 */

const platformAnimate = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'animate');

let runs: Array<{ readonly key: string; readonly from: string; readonly cancel: ReturnType<typeof vi.fn> }> = [];
/** What a run under way adds to an element's box, as the platform's transform does; cancelling the run drops it. */
const shifts = new Map<Element, number>();

/** What the scroll of the boxes around `element` takes off its place; a fixed box is out of the scroll around it. */
function scrolledOff(element: Element): number {
  let total = 0;
  for (let node: Element | undefined = element; node;) {
    if ((node as HTMLElement).style.position === 'fixed') break;
    const around: Element | undefined = node.parentElement ?? (node.parentNode as Partial<ShadowRoot> | null)?.host;
    total += around?.scrollTop ?? 0;
    node = around;
  }
  return total;
}

beforeEach(() => {
  runs = [];
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const alike = [...(this.getRootNode() as ParentNode).querySelectorAll(this.tagName)];
    const place = Number((this as HTMLElement).dataset.place ?? alike.indexOf(this));
    return new DOMRect(0, place * 10 - scrolledOff(this) + (shifts.get(this) ?? 0), 100, 10);
  });
  // On the prototype nearest to the elements: another file of the worker may leave its own `animate` there.
  Object.defineProperty(HTMLElement.prototype, 'animate', {
    configurable: true,
    value(this: Element, frames: Array<Keyframe>) {
      const cancel = vi.fn(() => shifts.delete(this));
      const run = { key: this.textContent ?? '', from: String(frames[0]!.transform), cancel };
      runs.push(run);
      return Object.assign(new EventTarget(), run) as unknown as Animation;
    },
  });
});
afterEach(() => {
  shifts.clear();
  document.documentElement.scrollTop = 0;
  if (platformAnimate) Object.defineProperty(HTMLElement.prototype, 'animate', platformAnimate);
  else Reflect.deleteProperty(HTMLElement.prototype, 'animate');
});

const moves = (): Array<string> => runs.map((run) => `${run.key} ${run.from}`);

function mountList(props: Record<string, unknown> = {}) {
  const items = ref(['a', 'b', 'c']);
  const list = () => h(AnimatedLayout, props, () => items.value.map((item) => h('p', { key: item }, item)));
  const wrapper = mount(list, { attachTo: document.body });
  return { items, wrapper };
}

describe('AnimatedLayout', () => {
  it('moves the children that changed place from where they were, and nothing on mount', async () => {
    const { items } = mountList();
    expect(runs).toHaveLength(0);
    items.value = ['b', 'a', 'c'];
    await nextTick();
    expect(moves()).toEqual(['b translate(0px, 10px) scale(1, 1)', 'a translate(0px, -10px) scale(1, 1)']);
  });

  it('leaves a scroll since the last change out of the move', async () => {
    const { items } = mountList();
    document.documentElement.scrollTop = 500;
    items.value = ['b', 'a', 'c'];
    await nextTick();
    expect(moves()).toEqual(['b translate(0px, 10px) scale(1, 1)', 'a translate(0px, -10px) scale(1, 1)']);
  });

  it('moves the group a removal above it pushed up, from where its children stood', async () => {
    const upper = ref(['a', 'b']);
    const lower = ref(['c', 'd']);
    const group = (items: Array<string>) => h(AnimatedLayout, () => items.map((item) => h('p', { key: item }, item)));
    mount(() => [group(upper.value), group(lower.value)], { attachTo: document.body });
    upper.value = ['a'];
    await nextTick();
    expect(moves()).toEqual(['c translate(0px, 10px) scale(1, 1)', 'd translate(0px, 10px) scale(1, 1)']);
  });

  it('starts an interrupted move from where the child is on screen', async () => {
    const { items, wrapper } = mountList();
    items.value = ['b', 'a', 'c'];
    await nextTick();
    shifts.set(wrapper.element.querySelector('p')!, 5);
    runs = [];
    items.value = ['a', 'b', 'c'];
    await nextTick();
    expect(moves()).toContain('b translate(0px, -5px) scale(1, 1)');
  });

  it('tracks the children a `v-for` renders, which reach the slot in a fragment', async () => {
    const items = ref(['a', 'b']);
    mount(() =>
      h(AnimatedLayout, () => [
        h(
          Fragment,
          items.value.map((item) => h('p', { key: item }, item)),
        ),
      ]),
    );
    items.value = ['b', 'a'];
    await nextTick();
    expect(runs.map((run) => run.key)).toEqual(['b', 'a']);
  });

  it('puts a new child in place without a move', async () => {
    const { items } = mountList();
    items.value = ['new', 'a', 'b', 'c'];
    await nextTick();
    expect(runs.map((run) => run.key)).toEqual(['a', 'b', 'c']);
  });

  it('cancels the runs under way on the next change and on unmount', async () => {
    const { items, wrapper } = mountList();
    items.value = ['b', 'a', 'c'];
    await nextTick();
    const [first] = runs;
    items.value = ['a', 'b', 'c'];
    await nextTick();
    expect(first!.cancel).toHaveBeenCalledOnce();
    const last = runs.at(-1)!;
    wrapper.unmount();
    expect(last.cancel).toHaveBeenCalledOnce();
  });

  it.each([{ isEnabled: false }, { isReducedMotion: true }])('moves the children at once with %j', async (props) => {
    const { items, wrapper } = mountList(props);
    items.value = ['c', 'b', 'a'];
    await nextTick();
    expect(runs).toHaveLength(0);
    expect(wrapper.text()).toBe('cba');
  });
});

describe('useFlip', () => {
  function mountBox(options: () => UseFlipOptions = () => ({}), around?: string) {
    const place = ref(0);
    const isShown = ref(true);
    const Box = defineComponent({
      setup() {
        const el = useTemplateRef<HTMLElement>('el');
        useFlip(el, place, options);
        const box = () => (isShown.value ? h('p', { ref: 'el', 'data-place': place.value }, 'box') : null);
        return () => (around ? h('div', { style: around }, [box()]) : box());
      },
    });
    return { place, isShown, wrapper: mount(Box, { attachTo: document.body }) };
  }

  it('animates the element from its old place when a dependency moves it', async () => {
    const { place } = mountBox();
    expect(runs).toHaveLength(0);
    place.value = 3;
    await nextTick();
    expect(moves()).toEqual(['box translate(0px, -30px) scale(1, 1)']);
  });

  it('leaves a scroll since the last change out of the move', async () => {
    const { place } = mountBox();
    document.documentElement.scrollTop = 500;
    place.value = 3;
    await nextTick();
    expect(moves()).toEqual(['box translate(0px, -30px) scale(1, 1)']);
  });

  it('leaves the scroll of a panel around it out of the move', async () => {
    const { place, wrapper } = mountBox();
    wrapper.element.parentElement!.scrollTop = 200;
    place.value = 3;
    await nextTick();
    expect(moves()).toEqual(['box translate(0px, -30px) scale(1, 1)']);
  });

  it('leaves a page scroll out of the move of an element in a shadow root', async () => {
    const host = document.body.appendChild(document.createElement('div'));
    const box = host.attachShadow({ mode: 'open' }).appendChild(document.createElement('p'));
    box.textContent = 'box';
    const place = ref(0);
    const scope = effectScope();
    scope.run(() => useFlip(box, place));
    document.documentElement.scrollTop = 500;
    place.value = 3;
    box.dataset.place = '3';
    await nextTick();
    expect(moves()).toEqual(['box translate(0px, -30px) scale(1, 1)']);
    scope.stop();
  });

  it('counts no page scroll against an element in a fixed box', async () => {
    const { place } = mountBox(undefined, 'position: fixed');
    document.documentElement.scrollTop = 500;
    place.value = 3;
    await nextTick();
    expect(moves()).toEqual(['box translate(0px, -30px) scale(1, 1)']);
  });

  it('counts no page scroll against an element that is fixed itself', async () => {
    const box = document.body.appendChild(document.createElement('p'));
    box.textContent = 'box';
    box.style.position = 'fixed';
    const place = ref(0);
    const scope = effectScope();
    scope.run(() => useFlip(box, place));
    document.documentElement.scrollTop = 500;
    place.value = 3;
    box.dataset.place = '3';
    await nextTick();
    expect(moves()).toEqual(['box translate(0px, -30px) scale(1, 1)']);
    scope.stop();
  });

  it('moves rows keyed on their place from where each stood, though an earlier row has left by then', async () => {
    const Row = defineComponent({
      props: { index: { type: Number, required: true }, name: { type: String, required: true } },
      setup(props) {
        const el = useTemplateRef<HTMLElement>('el');
        useFlip(el, () => props.index);
        return () => h('li', { ref: 'el' }, props.name);
      },
    });
    const items = ref(['a', 'b', 'c', 'd']);
    const rows = () =>
      h(
        'ul',
        items.value.map((name, index) => h(Row, { key: name, index, name })),
      );
    mount(rows, { attachTo: document.body });
    items.value = ['d', 'c', 'b'];
    await nextTick();
    expect(moves().sort()).toEqual([
      'b translate(0px, -10px) scale(1, 1)',
      'c translate(0px, 10px) scale(1, 1)',
      'd translate(0px, 30px) scale(1, 1)',
    ]);
  });

  it('starts an interrupted move from where the element is, though the page scrolls between the reads', async () => {
    const { place, wrapper } = mountBox();
    place.value = 3;
    await nextTick();
    shifts.set(wrapper.element, -20);
    runs[0]!.cancel.mockImplementation(() => {
      // A browser may move its scroll anchor at the layout that follows a cancel.
      document.documentElement.scrollTop = 20;
      return shifts.delete(wrapper.element);
    });
    place.value = 5;
    await nextTick();
    expect(moves().at(-1)).toBe('box translate(0px, -40px) scale(1, 1)');
  });

  it('reads the box of an element that appears after mount', async () => {
    const { place, isShown } = mountBox();
    isShown.value = false;
    await nextTick();
    isShown.value = true;
    await nextTick();
    place.value = 3;
    await nextTick();
    expect(moves()).toEqual(['box translate(0px, -30px) scale(1, 1)']);
  });

  it('follows an element of an effect scope outside a component', async () => {
    const box = document.body.appendChild(document.createElement('p'));
    box.textContent = 'box';
    const place = ref(0);
    const scope = effectScope();
    scope.run(() => useFlip(box, place));
    place.value = 3;
    box.dataset.place = '3';
    await nextTick();
    expect(moves()).toEqual(['box translate(0px, -30px) scale(1, 1)']);
    scope.stop();
  });

  it('cancels the run under way on the next change and with its scope', async () => {
    const { place, wrapper } = mountBox();
    place.value = 3;
    await nextTick();
    place.value = 5;
    await nextTick();
    expect(runs[0]!.cancel).toHaveBeenCalledOnce();
    wrapper.unmount();
    expect(runs[1]!.cancel).toHaveBeenCalledOnce();
  });

  it.each([{ isEnabled: false }, { isReducedMotion: true }])('moves the element at once with %j', async (options) => {
    const { place, wrapper } = mountBox(() => options);
    place.value = 3;
    await nextTick();
    expect(runs).toHaveLength(0);
    expect(wrapper.attributes('data-place')).toBe('3');
  });
});
