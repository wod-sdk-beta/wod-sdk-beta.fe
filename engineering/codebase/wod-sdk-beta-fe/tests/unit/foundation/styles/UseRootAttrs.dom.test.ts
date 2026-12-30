import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type VueWrapper } from '@vue/test-utils';
import { defineComponent, h, nextTick, shallowRef, type Component } from 'vue';
import type { RootAttrs } from '@src/foundation/styles';
import { AttrsBare, AttrsRoot, AttrsWrapper } from './UseRootAttrsCases';

const wrappers: Array<VueWrapper> = [];
afterEach(() => {
  for (const wrapper of wrappers.splice(0)) wrapper.unmount();
  document.body.innerHTML = '';
});

/** Waits for the render, then for the clock to move: Vue drops an event stamped as its listener attached. */
async function settle(): Promise<void> {
  await nextTick();
  const at = Date.now();
  while (Date.now() === at) await Promise.resolve();
}

/** Mounts `component` under a parent that binds one attribute bag, which `bind` replaces. */
function mountWithBag(component: Component, initial: Record<string, unknown> = {}) {
  const bag = shallowRef(initial);
  const wrapper = mount(defineComponent({ render: () => h(component, { ...bag.value }) }), { attachTo: document.body });
  wrappers.push(wrapper);
  return {
    wrapper,
    async bind(next: Record<string, unknown>): Promise<void> {
      bag.value = next;
      await settle();
    },
  };
}

describe('useRootAttrs', () => {
  it.each([
    ['the root', AttrsRoot, 'div'],
    ['an inner control', AttrsWrapper, 'input'],
  ] as const)('forwards to %s an attribute first bound after mounting with none', async (_, component, tag) => {
    const { wrapper, bind } = mountWithBag(component);
    await bind({ 'data-late': 'yes', id: 'late' });
    expect(wrapper.get(tag).attributes('data-late')).toBe('yes');
    expect(wrapper.get(tag).attributes('id')).toBe('late');
  });

  it('drops an attribute and a class the caller takes back', async () => {
    const { wrapper, bind } = mountWithBag(AttrsRoot, { 'data-x': '1', class: 'px-4' });
    await bind({});
    expect(wrapper.get('div').attributes('data-x')).toBeUndefined();
    expect(wrapper.get('div').classes()).toEqual(['px-2', 'text-sm']);
  });

  it.each([
    ['a string', 'px-4 rounded'],
    ['an array', ['px-4', ['rounded']]],
    ['an object', { 'px-4': true, rounded: true, hidden: false }],
  ])('merges a caller class given as %s after the base, so the caller wins', async (_, given) => {
    const { wrapper, bind } = mountWithBag(AttrsRoot);
    await bind({ class: given });
    expect(wrapper.get('div').classes()).toEqual(['text-sm', 'px-4', 'rounded']);
  });

  it('merges a caller class into the wrapper and keeps it off the inner control', () => {
    const { wrapper } = mountWithBag(AttrsWrapper, { class: 'absolute', name: 'q' });
    expect(wrapper.get('label').classes()).toEqual(['absolute']);
    expect(wrapper.get('input').attributes('class')).toBeUndefined();
    expect(wrapper.get('input').attributes('name')).toBe('q');
  });

  it('re-reads the base when a prop it reads changes', async () => {
    const { wrapper, bind } = mountWithBag(AttrsRoot);
    await bind({ isWide: true });
    expect(wrapper.get('div').classes()).toContain('w-full');
  });

  it('keeps `class` and the owned keys out of `rest`, bound at mount or later', async () => {
    let split: RootAttrs | undefined;
    const onSplit = (value: RootAttrs): void => {
      split = value;
    };
    const owned = { class: 'px-4', title: 'mine', onDblclick: vi.fn() };

    const { wrapper, bind } = mountWithBag(AttrsRoot, { ...owned, 'data-kept': '1', onSplit });
    expect(Object.keys(split!.rest.value)).toEqual(['data-kept']);

    await bind({ onSplit });
    await bind({ ...owned, 'data-later': '2', onSplit });
    expect(Object.keys(split!.rest.value)).toEqual(['data-later']);
    await wrapper.get('div').trigger('dblclick');
    expect(owned.onDblclick).not.toHaveBeenCalled();
    expect(wrapper.get('div').attributes('title')).toBeUndefined();
  });

  it('keeps listeners, chained ones too, also when first bound after mounting', async () => {
    const first = vi.fn();
    const second = vi.fn();
    const onKeydown = vi.fn();
    const { wrapper, bind } = mountWithBag(AttrsRoot);
    await bind({ onClick: [first, second], onKeydown });
    await wrapper.get('div').trigger('click');
    await wrapper.get('div').trigger('keydown');
    expect(first).toHaveBeenCalledTimes(1);
    expect(second).toHaveBeenCalledTimes(1);
    expect(onKeydown).toHaveBeenCalledTimes(1);
  });

  it('takes no base and no owned keys', async () => {
    const { wrapper, bind } = mountWithBag(AttrsBare);
    expect(wrapper.get('span').classes()).toEqual([]);
    await bind({ class: 'a b', title: 't' });
    expect(wrapper.get('span').classes()).toEqual(['a', 'b']);
    expect(wrapper.get('span').attributes('title')).toBe('t');
  });
});
