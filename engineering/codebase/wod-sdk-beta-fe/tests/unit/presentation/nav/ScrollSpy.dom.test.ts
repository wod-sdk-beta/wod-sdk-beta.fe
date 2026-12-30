import { describe, expect, it, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { defineComponent, h, nextTick, ref } from 'vue';
import { ScrollSpy, useScrollSpy } from '@src/presentation/nav';
import { settle } from '../../../support/Async';

/** Stubs the observer; `report` hands it entries for the sections in view, as the browser does. */
function stubObserver() {
  const created = vi.fn();
  const observe = vi.fn();
  const disconnect = vi.fn();
  let report!: (tops: Readonly<Record<string, number | null>>) => void;
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(callback: IntersectionObserverCallback) {
        created();
        report = (tops) => {
          const entries = Object.entries(tops).map(([id, top]) => ({
            target: document.getElementById(id)!,
            isIntersecting: top !== null,
            boundingClientRect: new DOMRect(0, top ?? 0),
          }));
          callback(entries as unknown as Array<IntersectionObserverEntry>, this as unknown as IntersectionObserver);
        };
      }
      observe = observe;
      unobserve = vi.fn();
      disconnect = disconnect;
    },
  );
  return { created, observe, disconnect, report: (tops: Readonly<Record<string, number | null>>) => report(tops) };
}

describe('useScrollSpy', () => {
  it('observes headings rendered by its own component and clears removed sections', async () => {
    const { observe, disconnect, report } = stubObserver();
    const ids = ref(['section']);
    const wrapper = mount(
      defineComponent({
        setup() {
          const active = useScrollSpy(ids);
          return () => h('div', [h('h2', { id: 'section' }, 'Section'), h('output', active.value ?? '')]);
        },
      }),
      { attachTo: document.body },
    );
    await nextTick();
    expect(observe).toHaveBeenCalledExactlyOnceWith(wrapper.get('h2').element);
    report({ section: 0 });
    await nextTick();
    expect(wrapper.get('output').text()).toBe('section');
    ids.value = [];
    await nextTick();
    expect(wrapper.get('output').text()).toBe('');
    expect(disconnect).toHaveBeenCalledOnce();
  });
});

describe('ScrollSpy', () => {
  it('hands the topmost section in view to its slot and reports each change', async () => {
    const { report } = stubObserver();
    document.body.innerHTML = '<h2 id="intro"></h2><h2 id="usage"></h2>';
    const wrapper = mount(ScrollSpy, {
      props: { ids: ['intro', 'usage'] },
      slots: { default: ({ activeId }: { activeId: string | null }) => h('output', activeId ?? 'none') },
    });
    await nextTick();
    expect(wrapper.get('output').text()).toBe('none');

    report({ usage: 240, intro: 20 });
    await nextTick();
    expect(wrapper.get('output').text()).toBe('intro');

    report({ intro: null });
    await nextTick();
    expect(wrapper.get('output').text()).toBe('usage');
    expect(wrapper.emitted('active-change')).toEqual([[null], ['intro'], ['usage']]);
  });

  it('keeps its observer and its section while the caller passes an equal list on every render', async () => {
    const { created, report } = stubObserver();
    document.body.innerHTML = '<h2 id="intro"></h2>';
    const changes: Array<string | null> = [];
    const active = ref<string | null>(null);
    mount({
      render: () => [
        h(ScrollSpy, {
          ids: ['intro'],
          threshold: [0, 0.5],
          onActiveChange: (id: string | null) => {
            changes.push(id);
            active.value = id;
          },
        }),
        h('output', active.value ?? ''),
      ],
    });
    await nextTick();
    report({ intro: 20 });
    await settle();
    expect(changes).toEqual([null, 'intro']);
    expect(created).toHaveBeenCalledOnce();
  });
});
